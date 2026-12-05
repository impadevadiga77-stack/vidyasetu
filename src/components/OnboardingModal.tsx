import { useState } from 'react';
import { Check, Cloud, LogOut, Plus, Shield, Users, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { SUBJECT_OPTIONS, SUPPORTED_LANGUAGES } from '../data/curriculum';
import type { LanguageCode, StudentProfile } from '../types/learning';

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
  profiles: StudentProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (input: {
    nickname: string;
    grade: 6 | 7 | 8;
    preferredLanguage: LanguageCode;
    subject: string;
    learningGoal: string;
  }) => void;
  firebaseUser: User | null;
  cloudSyncStatus: string;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
}

export function getProfileAvatarSrc(avatarKey: StudentProfile['avatarKey']): string | null {
  if (avatarKey === 'aryan') return '/src/assets/images/avatar_student_aarav_1796413702024.jpg';
  if (avatarKey === 'ananya') return '/src/assets/images/avatar_student_ananya_1796413704006.jpg';
  return null;
}

export function OnboardingModal({
  open,
  onClose,
  profiles,
  activeProfileId,
  onSelectProfile,
  onCreateProfile,
  firebaseUser,
  cloudSyncStatus,
  onSignInGoogle,
  onSignOutGoogle,
}: OnboardingModalProps) {
  const [tab, setTab] = useState<'switch' | 'create'>('switch');
  const [nickname, setNickname] = useState('');
  const [grade, setGrade] = useState<6 | 7 | 8>(7);
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>('kn');
  const [subject, setSubject] = useState(SUBJECT_OPTIONS[0]);
  const [learningGoal, setLearningGoal] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  if (!open) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      setFormError('Please enter a nickname (at least 2 characters).');
      return;
    }
    setFormError(null);
    onCreateProfile({
      nickname: trimmed.slice(0, 40),
      grade,
      preferredLanguage,
      subject,
      learningGoal:
        learningGoal.trim() || `Build confidence in Class ${grade} ${subject} at my own pace.`,
    });
    setNickname('');
    setLearningGoal('');
    setTab('switch');
    onClose();
  };

  const handleGoogleClick = async () => {
    setAuthBusy(true);
    try {
      await onSignInGoogle();
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Student Profiles and Shared Device Mode"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-stone-900 dark:text-white">
              Shared Device Profiles &amp; Onboarding
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Each student has isolated language preferences, mastery scores, tutor memory, and XP.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile switcher"
            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Firebase Google Auth Cloud Sync Box */}
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF7F2] dark:bg-stone-950/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Cloud className="h-5 w-5 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-stone-900 dark:text-white">
                {firebaseUser
                  ? `Signed in as ${firebaseUser.displayName || firebaseUser.email}`
                  : 'Sync Profiles with Google & Firestore'}
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                {firebaseUser
                  ? cloudSyncStatus
                  : 'Sign in with Google to save profiles, session logs, and teacher policies to Firestore.'}
              </p>
            </div>
          </div>

          {firebaseUser ? (
            <button
              type="button"
              onClick={() => void onSignOutGoogle()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleGoogleClick()}
              disabled={authBusy}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-60 shrink-0"
            >
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
        </div>

        {/* Switch vs Create Tabs */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-stone-800">
          <button
            type="button"
            onClick={() => setTab('switch')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              tab === 'switch'
                ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Switch Student ({profiles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('create')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              tab === 'create'
                ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            New Student Profile
          </button>
        </div>

        {tab === 'switch' ? (
          <div className="space-y-3">
            {profiles.map((p) => {
              const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === p.preferredLanguage);
              const isActive = p.id === activeProfileId;
              const avatarSrc = getProfileAvatarSrc(p.avatarKey);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSelectProfile(p.id);
                    onClose();
                  }}
                  className={`w-full text-left rounded-xl border p-4 flex items-center justify-between gap-4 transition-colors ${
                    isActive
                      ? 'border-indigo-600 bg-indigo-50/50 dark:border-indigo-400 dark:bg-indigo-950/30'
                      : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={`${p.nickname} avatar`}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 rounded-xl object-cover border border-stone-200 dark:border-stone-700 shrink-0"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200 flex items-center justify-center font-display text-lg font-bold shrink-0">
                        {p.nickname.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-stone-900 dark:text-white truncate">
                          {p.nickname}
                        </p>
                        {p.isDemoSeed && (
                          <span className="text-[11px] text-stone-500 dark:text-stone-400">
                            · Demo Profile
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-600 dark:text-stone-300 truncate">
                        Class {p.grade} · {langObj?.nativeName || p.preferredLanguage} · {p.xp} XP ·{' '}
                        {p.tutorMessages.length} tutor turns
                      </p>
                    </div>
                  </div>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 shrink-0">
                      <Check className="h-4 w-4" />
                      Active
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <form onSubmit={handleCreate} className="space-y-4">
            {formError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="student-nickname"
                  className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                >
                  Student Nickname (no full name needed)
                </label>
                <input
                  id="student-nickname"
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="e.g., Rohan, Meera"
                  maxLength={40}
                  required
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="student-grade"
                  className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                >
                  Class / Grade
                </label>
                <select
                  id="student-grade"
                  value={grade}
                  onChange={(e) => setGrade(Number(e.target.value) as 6 | 7 | 8)}
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100"
                >
                  <option value={6}>Class 6</option>
                  <option value={7}>Class 7</option>
                  <option value={8}>Class 8</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="student-lang"
                  className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                >
                  Preferred Language
                </label>
                <select
                  id="student-lang"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.name}) — {l.tier === 'verified' ? 'Tested' : 'Beta'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="student-subject"
                  className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                >
                  Focus Subject
                </label>
                <select
                  id="student-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100"
                >
                  {SUBJECT_OPTIONS.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="student-goal"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
              >
                Learning Goal
              </label>
              <input
                id="student-goal"
                type="text"
                value={learningGoal}
                onChange={(e) => setLearningGoal(e.target.value)}
                placeholder="e.g., Master fractions and decimals before unit exams"
                maxLength={200}
                className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTab('switch')}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-700 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-800 transition-colors"
              >
                Create &amp; Switch Profile
              </button>
            </div>
          </form>
        )}

        <div className="flex items-start gap-2 pt-3 border-t border-stone-200 dark:border-stone-800 text-[11px] text-stone-500 dark:text-stone-400">
          <Shield className="h-4 w-4 shrink-0 mt-0.5 text-stone-400" />
          <p>
            Shared-device demo profiles use browser LocalStorage for quick classroom switching and
            are not production authentication. Sign in with Google above to persist profiles in
            Firebase Firestore.
          </p>
        </div>
      </div>
    </div>
  );
}
