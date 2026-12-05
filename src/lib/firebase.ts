import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { ConceptId, StudentProfile, TeacherPolicy } from '../types/learning';
import { getRecommendedConcept } from './adaptiveEngine';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : 'profile_default';
}

export async function signInWithGoogleAccount(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserAccountDoc(result.user);
  return result.user;
}

export async function signOutGoogleAccount(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function ensureUserAccountDoc(user: User): Promise<void> {
  const userId = sanitizeFirestoreId(user.uid);
  const path = `users/${userId}`;
  const ref = doc(db, 'users', userId);
  try {
    const existing = await getDoc(ref);
    const displayName = (user.displayName || 'VidyaSetu Learner').slice(0, 100);
    const email = (user.email || 'user@example.com').slice(0, 254);

    if (!existing.exists()) {
      await setDoc(ref, {
        uid: userId,
        displayName,
        email,
        role: 'student',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncStudentProfileToFirestore(
  user: User,
  profile: StudentProfile,
  policy: TeacherPolicy
): Promise<void> {
  if (!user.emailVerified) return;
  const userId = sanitizeFirestoreId(user.uid);
  const profileId = sanitizeFirestoreId(profile.id);
  const path = `users/${userId}/profiles/${profileId}`;

  await ensureUserAccountDoc(user);

  const masteryScores: Record<string, number> = {};
  const strongConcepts: string[] = [];
  const weakConcepts: string[] = [];
  const misconceptions: string[] = [];
  let totalAttempts = 0;
  let hintsUsed = 0;

  for (const [cid, state] of Object.entries(profile.mastery)) {
    masteryScores[cid] = Math.max(0, Math.min(100, Math.round(state.score)));
    totalAttempts += state.attempts;
    hintsUsed += state.hintAssistedCount;
    if (state.score >= 70 && state.attempts >= 3) strongConcepts.push(cid);
    if (state.score < 55) weakConcepts.push(cid);
    for (const tag of Object.keys(state.misconceptionCounts)) {
      if (misconceptions.length < 30) {
        misconceptions.push(tag.slice(0, 120));
      }
    }
  }

  const recommendedConcept = getRecommendedConcept(profile, policy);
  const initialDiag = profile.assessments.find((a) => a.type === 'diagnostic');
  const latestAssessment = profile.assessments[profile.assessments.length - 1];

  const payload = {
    profileId,
    ownerId: userId,
    nickname: profile.nickname.trim().slice(0, 60) || 'Student',
    grade: Math.max(6, Math.min(8, Math.round(profile.grade))),
    preferredLanguage: profile.preferredLanguage,
    subject: profile.subject.slice(0, 60),
    learningGoal: profile.learningGoal.slice(0, 300),
    avatarKey: profile.avatarKey.slice(0, 40),
    xp: Math.max(0, Math.min(1000000, Math.round(profile.xp))),
    streakDays: Math.max(0, Math.min(3650, Math.round(profile.streakDays))),
    dailyGoalTarget: Math.max(1, Math.min(50, Math.round(profile.dailyGoalTarget))),
    dailyGoalProgress: Math.max(0, Math.min(100, Math.round(profile.dailyGoalProgress))),
    currentDifficulty: Math.max(
      1,
      Math.min(3, Math.round(profile.mastery[recommendedConcept]?.currentDifficulty ?? 1))
    ),
    recommendedConcept: recommendedConcept.slice(0, 80),
    masteryScores,
    strongConcepts: strongConcepts.slice(0, 20),
    weakConcepts: weakConcepts.slice(0, 20),
    misconceptions: misconceptions.slice(0, 30),
    achievements: profile.achievements.map((a) => a.slice(0, 120)).slice(0, 20),
    diagnosticCompleted: Boolean(initialDiag),
    initialAccuracy: initialDiag?.overallAccuracy ?? 0,
    latestAccuracy: latestAssessment?.overallAccuracy ?? 0,
    totalAttempts: Math.min(100000, totalAttempts),
    hintsUsed: Math.min(100000, hintsUsed),
    updatedAt: serverTimestamp(),
  };

  const ref = doc(db, 'users', userId, 'profiles', profileId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncTeacherPolicyToFirestore(
  user: User,
  policy: TeacherPolicy
): Promise<void> {
  if (!user.emailVerified) return;
  const userId = sanitizeFirestoreId(user.uid);
  const policyId = sanitizeFirestoreId(policy.profileId);
  const path = `users/${userId}/teacherPolicies/${policyId}`;

  const ref = doc(db, 'users', userId, 'teacherPolicies', policyId);
  const payload = {
    policyId,
    ownerId: userId,
    profileId: policyId,
    aiTutorEnabled: Boolean(policy.aiTutorEnabled),
    socraticOnly: Boolean(policy.socraticOnly),
    maxDifficulty: Math.max(1, Math.min(3, Math.round(policy.maxDifficulty))),
    allowedSubjects: policy.allowedSubjects.map((s) => s.slice(0, 120)).slice(0, 10),
    assignedConcepts: policy.assignedConcepts.map((c) => c.slice(0, 120)).slice(0, 15),
    overrideRecommendation: (policy.overrideRecommendation || '').slice(0, 120),
    teacherNote: policy.teacherNote.slice(0, 500),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, payload);
    } else {
      await updateDoc(ref, {
        aiTutorEnabled: payload.aiTutorEnabled,
        socraticOnly: payload.socraticOnly,
        maxDifficulty: payload.maxDifficulty,
        allowedSubjects: payload.allowedSubjects,
        assignedConcepts: payload.assignedConcepts,
        overrideRecommendation: payload.overrideRecommendation,
        teacherNote: payload.teacherNote,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function logLearningSessionToFirestore(
  user: User,
  profileId: string,
  session: {
    sessionId: string;
    sessionType: 'diagnostic' | 'reassessment' | 'practice' | 'tutor';
    conceptId: ConceptId;
    language: StudentProfile['preferredLanguage'];
    accuracy: number;
    questionsAnswered: number;
    hintsUsed: number;
    summary: string;
  }
): Promise<void> {
  if (!user.emailVerified) return;
  const userId = sanitizeFirestoreId(user.uid);
  const pid = sanitizeFirestoreId(profileId);
  const sid = sanitizeFirestoreId(session.sessionId);
  const path = `users/${userId}/profiles/${pid}/sessions/${sid}`;

  const ref = doc(db, 'users', userId, 'profiles', pid, 'sessions', sid);
  try {
    await setDoc(ref, {
      sessionId: sid,
      ownerId: userId,
      profileId: pid,
      sessionType: session.sessionType,
      conceptId: session.conceptId.slice(0, 80),
      language: session.language,
      accuracy: Math.max(0, Math.min(100, Number(session.accuracy) || 0)),
      questionsAnswered: Math.max(0, Math.min(100, Math.round(session.questionsAnswered))),
      hintsUsed: Math.max(0, Math.min(100, Math.round(session.hintsUsed))),
      summary: session.summary.slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadCloudProfileSummaries(user: User): Promise<number> {
  if (!user.emailVerified) return 0;
  const userId = sanitizeFirestoreId(user.uid);
  const path = `users/${userId}/profiles`;
  try {
    const snap = await getDocs(collection(db, 'users', userId, 'profiles'));
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
