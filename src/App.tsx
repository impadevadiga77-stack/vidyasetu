import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Brain,
  GraduationCap,
  Home,
  Languages,
  LayoutDashboard,
  MessageSquare,
  Moon,
  Sun,
  Target,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  createDefaultTeacherPolicy,
  createInitialMasteryMap,
  SUPPORTED_LANGUAGES,
} from './data/curriculum';
import { applyAdaptiveAttempt, getRecommendedConcept } from './lib/adaptiveEngine';
import {
  loadCloudProfileSummaries,
  signInWithGoogleAccount,
  signOutGoogleAccount,
  subscribeAuth,
  syncStudentProfileToFirestore,
  syncTeacherPolicyToFirestore,
} from './lib/firebase';
import { loadWorkspaceState, saveWorkspaceState, type WorkspaceState } from './lib/storage';
import type {
  AdaptiveDecision,
  AiDiagnosticStatus,
  AssessmentSnapshot,
  AttemptRecord,
  ConceptId,
  LanguageCode,
  StudentProfile,
  TeacherPolicy,
  TutorMessage,
} from './types/learning';
import { AdaptivePractice } from './components/AdaptivePractice';
import { AiStatusDrawer } from './components/AiStatusDrawer';
import { AiTutorPanel } from './components/AiTutorPanel';
import { DiagnosticAssessment } from './components/DiagnosticAssessment';
import { LandingPage } from './components/LandingPage';
import { LiveTranslatorPanel } from './components/LiveTranslatorPanel';
import { getProfileAvatarSrc, OnboardingModal } from './components/OnboardingModal';
import { StudentDashboard } from './components/StudentDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';

type AppTab = 'dashboard' | 'diagnostic' | 'tutor' | 'practice' | 'translate' | 'teacher';

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => loadWorkspaceState());
  const [showLanding, setShowLanding] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [diagnosticMode, setDiagnosticMode] = useState<'diagnostic' | 'reassessment'>('diagnostic');
  const [activeConceptId, setActiveConceptId] = useState<ConceptId>('fractions');
  const [autoGeneratePractice, setAutoGeneratePractice] = useState(false);

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiDiagnosticStatus | null>(null);

  // Server-verified Demo Teacher session held ONLY in memory (never LocalStorage)
  const [teacherToken, setTeacherToken] = useState<string | null>(null);
  const [teacherName, setTeacherName] = useState<string | null>(null);

  // Firebase Auth & Firestore Cloud Sync
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState('Local shared-device storage active');

  const activeProfile =
    workspace.profiles.find((p) => p.id === workspace.activeProfileId) ?? workspace.profiles[0];
  const activePolicy =
    workspace.policies[activeProfile.id] ?? createDefaultTeacherPolicy(activeProfile.id);

  // Persist workspace to LocalStorage
  useEffect(() => {
    saveWorkspaceState(workspace);
  }, [workspace]);

  // Apply light/dark theme class to root element
  useEffect(() => {
    const root = document.documentElement;
    if (workspace.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [workspace.theme]);

  // Non-blocking AI health status fetch on mount (never blocks landing page!)
  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setAiStatus(data as AiDiagnosticStatus);
      })
      .catch(() => {});
  }, []);

  // Subscribe to Firebase Auth state & check cloud profile count on sign-in
  useEffect(() => {
    const unsubscribe = subscribeAuth((user: User | null) => {
      setFirebaseUser(user);
      if (!user) {
        setCloudSyncStatus('Local shared-device storage active');
        return;
      }
      setCloudSyncStatus('Connecting to Firebase Firestore...');
      loadCloudProfileSummaries(user)
        .then((cloudCount) => {
          if (cloudCount > 0) {
            setCloudSyncStatus(`Connected to Firestore (${cloudCount} cloud profile(s) synced)`);
          } else {
            setCloudSyncStatus('Connected to Firestore — changes sync automatically');
          }
        })
        .catch(() => {
          setCloudSyncStatus('Signed in (Firestore sync will retry on next change)');
        });
    });
    return unsubscribe;
  }, []);

  const syncProfileCloud = useCallback(
    (profile: StudentProfile, policy: TeacherPolicy) => {
      if (!firebaseUser) return;
      void syncStudentProfileToFirestore(firebaseUser, profile, policy)
        .then(() => setCloudSyncStatus(`Synced to Firestore at ${new Date().toLocaleTimeString()}`))
        .catch(() => {});
    },
    [firebaseUser]
  );

  const updateActiveProfile = useCallback(
    (updater: (current: StudentProfile) => StudentProfile) => {
      setWorkspace((prev) => {
        const nextProfiles = prev.profiles.map((p) => {
          if (p.id !== prev.activeProfileId) return p;
          const updated = { ...updater(p), updatedAt: new Date().toISOString() };
          const pol = prev.policies[p.id] ?? createDefaultTeacherPolicy(p.id);
          syncProfileCloud(updated, pol);
          return updated;
        });
        return { ...prev, profiles: nextProfiles };
      });
    },
    [syncProfileCloud]
  );

  const handleSelectProfile = (id: string) => {
    const target = workspace.profiles.find((p) => p.id === id);
    if (!target) return;
    setWorkspace((prev) => ({ ...prev, activeProfileId: id }));
    const pol = workspace.policies[id] ?? createDefaultTeacherPolicy(id);
    setActiveConceptId(getRecommendedConcept(target, pol));
  };

  const handleCreateProfile = (input: {
    nickname: string;
    grade: 6 | 7 | 8;
    preferredLanguage: LanguageCode;
    subject: string;
    learningGoal: string;
  }) => {
    const now = new Date().toISOString();
    const id = `student-${Date.now()}`;
    const newProfile: StudentProfile = {
      id,
      nickname: input.nickname,
      grade: input.grade,
      preferredLanguage: input.preferredLanguage,
      subject: input.subject,
      learningGoal: input.learningGoal,
      avatarKey: 'custom',
      isDemoSeed: false,
      createdAt: now,
      updatedAt: now,
      xp: 0,
      streakDays: 1,
      completedLessons: [],
      dailyGoalTarget: 5,
      dailyGoalProgress: 0,
      achievements: [],
      mastery: createInitialMasteryMap(),
      assessments: [],
      practiceHistory: [],
      adaptiveDecisions: [],
      tutorMessages: [],
    };
    const newPolicy = createDefaultTeacherPolicy(id);
    setWorkspace((prev) => ({
      ...prev,
      profiles: [...prev.profiles, newProfile],
      activeProfileId: id,
      policies: { ...prev.policies, [id]: newPolicy },
    }));
    setActiveConceptId('fractions');
    syncProfileCloud(newProfile, newPolicy);
    if (firebaseUser) {
      void syncTeacherPolicyToFirestore(firebaseUser, newPolicy).catch(() => {});
    }
  };

  const handleChangeLanguage = (lang: LanguageCode) => {
    updateActiveProfile((p) => ({ ...p, preferredLanguage: lang }));
  };

  const handleAppendTutorMessages = (newMessages: TutorMessage[]) => {
    updateActiveProfile((p) => {
      const nextAchievements = new Set(p.achievements);
      if (newMessages.some((m) => m.role === 'tutor')) {
        nextAchievements.add('Curious Socratic Learner');
      }
      return {
        ...p,
        xp: p.xp + 5,
        tutorMessages: [...p.tutorMessages, ...newMessages].slice(-40),
        achievements: Array.from(nextAchievements),
      };
    });
  };

  const handleCompleteAssessment = (snapshot: AssessmentSnapshot) => {
    updateActiveProfile((p) => {
      const nextMastery = { ...p.mastery };
      const nextDecisions = [...p.adaptiveDecisions];
      const pol = workspace.policies[p.id] ?? createDefaultTeacherPolicy(p.id);

      for (const att of snapshot.attempts) {
        const res = applyAdaptiveAttempt(nextMastery[att.conceptId], att, pol);
        nextMastery[att.conceptId] = res.updatedMastery;
        nextDecisions.push(res.decision);
      }

      const nextAchievements = new Set(p.achievements);
      nextAchievements.add(
        snapshot.type === 'diagnostic' ? 'Diagnostic Completed' : 'Reassessment Completed'
      );

      return {
        ...p,
        xp: p.xp + 40 + snapshot.correctCount * 10,
        dailyGoalProgress: p.dailyGoalProgress + snapshot.attempts.length,
        mastery: nextMastery,
        assessments: [...p.assessments, snapshot],
        adaptiveDecisions: nextDecisions.slice(-40),
        achievements: Array.from(nextAchievements),
      };
    });
  };

  const handleRecordPracticeAttempt = (attempt: AttemptRecord): AdaptiveDecision => {
    const currentConceptState = activeProfile.mastery[attempt.conceptId];
    const { updatedMastery, decision, xpAwarded } = applyAdaptiveAttempt(
      currentConceptState,
      attempt,
      activePolicy
    );

    updateActiveProfile((p) => {
      const nextAchievements = new Set(p.achievements);
      if (updatedMastery.consecutiveCorrect >= 2) {
        nextAchievements.add('2-in-a-Row Mastery Streak');
      }
      if (updatedMastery.score >= 70 && updatedMastery.attempts >= 3) {
        nextAchievements.add('Concept Proficient');
      }

      return {
        ...p,
        xp: p.xp + xpAwarded,
        dailyGoalProgress: p.dailyGoalProgress + 1,
        mastery: {
          ...p.mastery,
          [attempt.conceptId]: updatedMastery,
        },
        practiceHistory: [...p.practiceHistory, attempt].slice(-80),
        adaptiveDecisions: [...p.adaptiveDecisions, decision].slice(-40),
        achievements: Array.from(nextAchievements),
      };
    });

    return decision;
  };

  const handleStartTeacherSession = async (name: string) => {
    const res = await fetch('/api/teacher/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teacherName: name, mode: 'demo-teacher' }),
    });
    const data = await res.json();
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'Teacher verification failed.');
    }
    setTeacherToken(data.token as string);
    setTeacherName(data.teacherName as string);
  };

  const handleUpdatePolicy = (studentId: string, nextPolicy: TeacherPolicy) => {
    setWorkspace((prev) => ({
      ...prev,
      policies: {
        ...prev.policies,
        [studentId]: nextPolicy,
      },
    }));
    if (firebaseUser) {
      void syncTeacherPolicyToFirestore(firebaseUser, nextPolicy).catch(() => {});
    }
  };

  const handleResetStudentProgress = (studentId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== studentId) return p;
        const reset: StudentProfile = {
          ...p,
          xp: 0,
          completedLessons: [],
          dailyGoalProgress: 0,
          achievements: [],
          mastery: createInitialMasteryMap(),
          assessments: [],
          practiceHistory: [],
          adaptiveDecisions: [],
          tutorMessages: [],
          updatedAt: new Date().toISOString(),
        };
        const pol = prev.policies[p.id] ?? createDefaultTeacherPolicy(p.id);
        syncProfileCloud(reset, pol);
        return reset;
      }),
    }));
  };

  const handleQuickStartDemo = (lang: LanguageCode) => {
    const matching = workspace.profiles.find((p) => p.preferredLanguage === lang);
    if (matching) {
      handleSelectProfile(matching.id);
    } else {
      handleChangeLanguage(lang);
    }
    setShowLanding(false);
    setActiveTab('tutor');
    setActiveConceptId('fractions');
  };

  if (showLanding) {
    return (
      <LandingPage
        onStartLearning={() => {
          setShowLanding(false);
          setActiveTab('dashboard');
        }}
        onOpenTeacherPortal={() => {
          setShowLanding(false);
          setActiveTab('teacher');
        }}
        onQuickStartDemo={handleQuickStartDemo}
      />
    );
  }

  const avatarSrc = getProfileAvatarSrc(activeProfile.avatarKey);
  const activeLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === activeProfile.preferredLanguage);

  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'diagnostic', label: 'Diagnostic', icon: <Brain className="h-4 w-4" /> },
    { id: 'tutor', label: 'AI Tutor', icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'practice', label: 'Practice', icon: <Target className="h-4 w-4" /> },
    { id: 'translate', label: 'Live Translate', icon: <Languages className="h-4 w-4" /> },
    { id: 'teacher', label: 'Teacher', icon: <GraduationCap className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#0D1017] text-stone-900 dark:text-stone-100 flex flex-col">
      {/* Workspace Top Navigation */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 dark:bg-[#0D1017]/95 backdrop-blur-sm border-b border-stone-200 dark:border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand + Home */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowLanding(true)}
              className="font-display text-lg font-bold tracking-tight text-indigo-950 dark:text-white hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap"
            >
              VidyaSetu AI
            </button>
          </div>

          {/* Primary Workspace Tabs */}
          <nav
            aria-label="Workspace navigation"
            className="hidden lg:flex items-center gap-1"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-indigo-700 text-white'
                      : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Profile Switcher, AI Diagnostics, Theme */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
            >
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-6 w-6 rounded-lg object-cover"
                />
              ) : (
                <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              )}
              <span className="max-w-[90px] truncate">{activeProfile.nickname}</span>
              <span className="hidden sm:inline text-stone-400">·</span>
              <span className="hidden sm:inline text-indigo-700 dark:text-indigo-300">
                {activeLangObj?.nativeName}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAiDrawerOpen(true)}
              aria-label="Open AI Diagnostics"
              title="AI Diagnostics & Connection Test"
              className="rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-2 text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
            >
              <Activity className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            </button>

            <button
              type="button"
              onClick={() =>
                setWorkspace((prev) => ({
                  ...prev,
                  theme: prev.theme === 'dark' ? 'light' : 'dark',
                }))
              }
              aria-label="Toggle dark mode"
              className="rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 p-2 text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
            >
              {workspace.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Tab Strip */}
        <div className="lg:hidden border-t border-stone-200 dark:border-stone-800 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setShowLanding(true)}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-600 dark:text-stone-300 shrink-0"
          >
            <Home className="h-3.5 w-3.5" />
            Home
          </button>
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold shrink-0 transition-colors ${
                  active
                    ? 'bg-indigo-700 text-white'
                    : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'dashboard' && (
          <StudentDashboard
            profile={activeProfile}
            policy={activePolicy}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onFocusConcept={(cid, tab) => {
              setActiveConceptId(cid);
              setActiveTab(tab);
            }}
            onOpenReassessment={() => {
              setDiagnosticMode('reassessment');
              setActiveTab('diagnostic');
            }}
          />
        )}

        {activeTab === 'diagnostic' && (
          <DiagnosticAssessment
            profile={activeProfile}
            policy={activePolicy}
            mode={diagnosticMode}
            onModeChange={setDiagnosticMode}
            onCompleteAssessment={handleCompleteAssessment}
            onStartConceptLearning={(cid, tab) => {
              setActiveConceptId(cid);
              setActiveTab(tab);
            }}
          />
        )}

        {activeTab === 'tutor' && (
          <AiTutorPanel
            profile={activeProfile}
            policy={activePolicy}
            activeConceptId={activeConceptId}
            onChangeConcept={setActiveConceptId}
            onChangeLanguage={handleChangeLanguage}
            onAppendTutorMessages={handleAppendTutorMessages}
            onGeneratePracticeJump={(cid) => {
              setActiveConceptId(cid);
              setAutoGeneratePractice(true);
              setActiveTab('practice');
            }}
          />
        )}

        {activeTab === 'practice' && (
          <AdaptivePractice
            profile={activeProfile}
            policy={activePolicy}
            activeConceptId={activeConceptId}
            onChangeConcept={setActiveConceptId}
            onRecordAttempt={handleRecordPracticeAttempt}
            autoGenerateAi={autoGeneratePractice}
            onConsumeAutoGenerate={() => setAutoGeneratePractice(false)}
            onAskTutorAboutConcept={(cid) => {
              setActiveConceptId(cid);
              setActiveTab('tutor');
            }}
          />
        )}

        {activeTab === 'translate' && (
          <LiveTranslatorPanel defaultTargetLanguage={activeProfile.preferredLanguage} />
        )}

        {activeTab === 'teacher' && (
          <TeacherDashboard
            profiles={workspace.profiles}
            policies={workspace.policies}
            teacherToken={teacherToken}
            teacherName={teacherName}
            onStartTeacherSession={handleStartTeacherSession}
            onEndTeacherSession={() => {
              setTeacherToken(null);
              setTeacherName(null);
            }}
            onUpdatePolicy={handleUpdatePolicy}
            onResetStudentProgress={handleResetStudentProgress}
            onSwitchToStudentView={(studentId) => {
              handleSelectProfile(studentId);
              setActiveTab('dashboard');
            }}
          />
        )}
      </main>

      {/* Modals & Drawers */}
      <OnboardingModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        profiles={workspace.profiles}
        activeProfileId={activeProfile.id}
        onSelectProfile={handleSelectProfile}
        onCreateProfile={handleCreateProfile}
        firebaseUser={firebaseUser}
        cloudSyncStatus={cloudSyncStatus}
        onSignInGoogle={async () => {
          await signInWithGoogleAccount();
        }}
        onSignOutGoogle={async () => {
          await signOutGoogleAccount();
        }}
      />

      <AiStatusDrawer
        open={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        status={aiStatus}
        onRefreshStatus={setAiStatus}
      />
    </div>
  );
}
