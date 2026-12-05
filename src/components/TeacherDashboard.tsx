import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CONCEPTS, CONCEPT_LIST, SUBJECT_OPTIONS, SUPPORTED_LANGUAGES } from '../data/curriculum';
import { getMasteryTier } from '../lib/adaptiveEngine';
import type {
  ConceptId,
  DifficultyLevel,
  StudentProfile,
  TeacherClassInsight,
  TeacherPolicy,
} from '../types/learning';

interface TeacherDashboardProps {
  profiles: StudentProfile[];
  policies: Record<string, TeacherPolicy>;
  teacherToken: string | null;
  teacherName: string | null;
  onStartTeacherSession: (teacherName: string) => Promise<void>;
  onEndTeacherSession: () => void;
  onUpdatePolicy: (studentId: string, next: TeacherPolicy) => void;
  onResetStudentProgress: (studentId: string) => void;
  onSwitchToStudentView: (studentId: string) => void;
}

export function TeacherDashboard({
  profiles,
  policies,
  teacherToken,
  teacherName,
  onStartTeacherSession,
  onEndTeacherSession,
  onUpdatePolicy,
  onResetStudentProgress,
  onSwitchToStudentView,
}: TeacherDashboardProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(profiles[0]?.id ?? '');
  const [nameInput, setNameInput] = useState('Ms. Kavitha Rao (Demo Teacher)');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [classInsight, setClassInsight] = useState<TeacherClassInsight | null>(null);
  const [insightError, setInsightError] = useState<string | null>(null);
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);

  const selectedStudent =
    profiles.find((p) => p.id === selectedStudentId) ?? profiles[0] ?? null;
  const selectedPolicy = selectedStudent ? policies[selectedStudent.id] : null;

  const handleDemoTeacherLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSigningIn(true);
    setAuthError(null);
    try {
      await onStartTeacherSession(nameInput.trim() || 'Ms. Kavitha Rao (Demo Teacher)');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to start teacher session.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleGenerateInsights = async () => {
    if (!teacherToken) return;
    setLoadingInsights(true);
    setInsightError(null);
    try {
      const payload = {
        students: profiles.map((p) => {
          const vals = Object.values(p.mastery);
          const avg = Math.round(vals.reduce((s, m) => s + m.score, 0) / vals.length);
          const weak = vals
            .filter((m) => m.score < 60)
            .map((m) => `${CONCEPTS[m.conceptId].title} (${m.score}%)`);
          const misconceptions = vals.flatMap((m) =>
            Object.entries(m.misconceptionCounts).map(([tag, c]) => `${tag} (${c}x)`)
          );
          return {
            nickname: p.nickname,
            grade: p.grade,
            language: p.preferredLanguage,
            weakConcepts: weak,
            misconceptions: misconceptions.slice(0, 8),
            averageMastery: avg,
          };
        }),
      };

      const res = await fetch('/api/ai/class-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${teacherToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setInsightError(data.error || 'Unable to generate class insights.');
        return;
      }
      setClassInsight(data as TeacherClassInsight);
    } catch (err) {
      setInsightError(err instanceof Error ? err.message : 'Network error calling class insights.');
    } finally {
      setLoadingInsights(false);
    }
  };

  if (!teacherToken) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-8 space-y-6">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center shrink-0">
            <GraduationCap className="h-6 w-6 text-indigo-700 dark:text-indigo-300" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              Server-Verified Demo Teacher Access
            </p>
            <h1 className="font-display text-2xl font-bold text-stone-900 dark:text-white">
              Teacher Portal &amp; AI Guardrails
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-300">
              Start a server-verified demo teacher session to inspect class mastery heatmaps,
              generate Gemini instructional insights, and enforce per-student AI policies.
            </p>
          </div>
        </div>

        {authError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/30 p-3.5 text-xs text-rose-900 dark:text-rose-200">
            {authError}
          </div>
        )}

        <form onSubmit={handleDemoTeacherLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="teacher-demo-name"
              className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
            >
              Teacher Display Name
            </label>
            <input
              id="teacher-demo-name"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={60}
              required
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-4 py-2.5 text-sm text-stone-900 dark:text-stone-100"
            />
          </div>

          <button
            type="submit"
            disabled={signingIn}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-60 transition-colors"
          >
            {signingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {signingIn ? 'Verifying Session...' : 'Enter Teacher Portal (Demo Mode)'}
          </button>
        </form>

        <p className="text-xs text-stone-500 dark:text-stone-400 pt-3 border-t border-stone-200 dark:border-stone-800">
          Security Transparency: This hackathon demo issues a real server-side HMAC Bearer token
          kept only in React memory (never LocalStorage) to verify teacher-only API endpoints such as
          class insights.
        </p>
      </div>
    );
  }

  // Class Aggregates (derived strictly from live profiles)
  const studentRows = profiles.map((p) => {
    const vals = Object.values(p.mastery);
    const avg = Math.round(vals.reduce((s, m) => s + m.score, 0) / vals.length);
    const weakest = [...vals].sort((a, b) => a.score - b.score)[0];
    return { profile: p, avg, weakest };
  });

  const classAvgMastery = Math.round(
    studentRows.reduce((s, r) => s + r.avg, 0) / Math.max(1, studentRows.length)
  );
  const studentsNeedingSupport = studentRows.filter((r) => r.avg < 65 || r.weakest.score < 45);

  const misconceptionFrequency = new Map<string, number>();
  for (const p of profiles) {
    for (const m of Object.values(p.mastery)) {
      for (const [tag, count] of Object.entries(m.misconceptionCounts)) {
        misconceptionFrequency.set(tag, (misconceptionFrequency.get(tag) ?? 0) + count);
      }
    }
  }
  const topMisconceptions = Array.from(misconceptionFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const shortConceptLabel: Record<ConceptId, string> = {
    fractions: 'Fractions',
    integers: 'Integers',
    decimals_percentages: 'Decimals',
    ratios_proportions: 'Ratios',
    linear_equations: 'Equations',
    geometry_angles: 'Geometry',
  };

  const classChartData = CONCEPT_LIST.map((c) => {
    const avgForConcept = Math.round(
      profiles.reduce((s, p) => s + p.mastery[c.id].score, 0) / Math.max(1, profiles.length)
    );
    return {
      name: shortConceptLabel[c.id],
      AverageMastery: avgForConcept,
    };
  });

  return (
    <div className="space-y-8">
      {/* Teacher Header */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            Verified Teacher Session · {teacherName}
          </p>
          <h1 className="font-display text-2xl font-bold text-stone-900 dark:text-white">
            Classroom Mastery &amp; AI Policy Controls
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300">
            Monitor concept mastery across {profiles.length} student profiles, inspect recurring
            misconceptions, and enforce real server-checked AI guardrails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={loadingInsights}
            onClick={() => void handleGenerateInsights()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-60 transition-colors"
          >
            {loadingInsights ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {loadingInsights ? 'Analyzing Class...' : 'Generate AI Class Insights'}
          </button>
          <button
            type="button"
            onClick={onEndTeacherSession}
            className="rounded-xl border border-stone-300 dark:border-stone-700 px-3.5 py-2.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800"
          >
            Lock Portal
          </button>
        </div>
      </section>

      {/* Class Overview KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-1">
          <p className="text-xs text-stone-500 dark:text-stone-400">Active Student Profiles</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-stone-900 dark:text-white">
            {profiles.length}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Isolated shared-device &amp; cloud learners
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-1">
          <p className="text-xs text-stone-500 dark:text-stone-400">Class Average Mastery</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
            {classAvgMastery}%
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Across 6 Class 6–8 Math concepts
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-1">
          <p className="text-xs text-stone-500 dark:text-stone-400">Students Needing Support</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {studentsNeedingSupport.length}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Flagged by concept score &lt; 45% or avg &lt; 65%
          </p>
        </div>
      </section>

      {/* Gemini Class Insights Output */}
      {insightError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/30 p-4 text-xs text-rose-900 dark:text-rose-200">
          {insightError}
        </div>
      )}

      {classInsight && (
        <section className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-white dark:bg-stone-900 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
            <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">
              AI Instructional Coach Summary
            </h2>
            <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
              {classInsight.source === 'live-ai'
                ? `Gemini · ${classInsight.modelUsed}`
                : 'Deterministic Fallback'}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-200">
            {classInsight.overview}
          </p>

          {classInsight.priorityInterventions.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {classInsight.priorityInterventions.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 p-4 space-y-1"
                >
                  <p className="text-sm font-semibold text-stone-900 dark:text-white">
                    {item.studentNickname} · {item.concept}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">{item.reason}</p>
                  <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300 pt-1">
                    Action: {item.suggestedAction}
                  </p>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-stone-700 dark:text-stone-300 pt-2 border-t border-stone-200 dark:border-stone-800">
            <strong className="font-semibold">Recommended Small-Group Activity: </strong>
            {classInsight.recommendedGroupActivity}
          </p>
        </section>
      )}

      {/* Concept Mastery Heatmap Table */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">
            Class Concept Mastery Heatmap
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Click any student row to inspect and configure their AI guardrails below.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500 dark:text-stone-400">
                <th className="py-2.5 pr-4 font-semibold">Student</th>
                {CONCEPT_LIST.map((c) => (
                  <th key={c.id} className="py-2.5 px-2 font-semibold text-center">
                    {shortConceptLabel[c.id]}
                  </th>
                ))}
                <th className="py-2.5 pl-3 font-semibold text-right">AI Tutor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {profiles.map((p) => {
                const pol = policies[p.id];
                const isSelected = selectedStudent?.id === p.id;
                const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === p.preferredLanguage);
                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedStudentId(p.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'hover:bg-stone-50 dark:hover:bg-stone-800/40'
                    }`}
                  >
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-stone-900 dark:text-white">{p.nickname}</p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        Class {p.grade} · {langObj?.name || p.preferredLanguage}
                      </p>
                    </td>
                    {CONCEPT_LIST.map((c) => {
                      const m = p.mastery[c.id];
                      const cellClass =
                        m.score >= 70
                          ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : m.score >= 45
                            ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200'
                            : 'bg-amber-100/80 text-amber-950 dark:bg-amber-950/60 dark:text-amber-300';
                      return (
                        <td key={c.id} className="py-2 px-1.5 text-center">
                          <div
                            className={`rounded-lg py-1.5 px-2 font-mono font-semibold tabular-nums ${cellClass}`}
                            title={`${c.title}: ${m.score}% (${getMasteryTier(m.score, m.attempts)})`}
                          >
                            {m.score}%
                          </div>
                        </td>
                      );
                    })}
                    <td className="py-3 pl-3 text-right font-medium">
                      {pol?.aiTutorEnabled ? (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          {pol.socraticOnly ? 'Socratic' : 'Active'} · L{pol.maxDifficulty}
                        </span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400">Paused</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Per-Student Guardrails + Class Chart & Misconceptions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Real Teacher Control Panel */}
        {selectedStudent && selectedPolicy && (
          <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-4">
              <div>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Enforced in UI &amp; Server API
                </p>
                <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">
                  Teacher Controls for {selectedStudent.nickname}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSwitchToStudentView(selectedStudent.id)}
                className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
              >
                Preview as {selectedStudent.nickname} →
              </button>
            </div>

            <div className="space-y-4">
              {/* Toggle 1: Enable/Disable AI Tutor */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-stone-900 dark:text-white">
                    Enable AI Tutor
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    When disabled, server returns HTTP 403 and pauses AI chat for this student.
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Enable AI Tutor"
                  checked={selectedPolicy.aiTutorEnabled}
                  onChange={(e) =>
                    onUpdatePolicy(selectedStudent.id, {
                      ...selectedPolicy,
                      aiTutorEnabled: e.target.checked,
                    })
                  }
                  className="h-5 w-5 accent-indigo-700 rounded cursor-pointer"
                />
              </div>

              {/* Toggle 2: Socratic-Only Mode */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-stone-900 dark:text-white">
                    Enforce Socratic-Only Mode
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Locks the student tutor to guided questions instead of direct answer reveals.
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Enforce Socratic-Only Mode"
                  checked={selectedPolicy.socraticOnly}
                  onChange={(e) =>
                    onUpdatePolicy(selectedStudent.id, {
                      ...selectedPolicy,
                      socraticOnly: e.target.checked,
                    })
                  }
                  className="h-5 w-5 accent-indigo-700 rounded cursor-pointer"
                />
              </div>

              {/* Max Difficulty & Override Recommendation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-100 dark:border-stone-800">
                <div className="space-y-1.5">
                  <label
                    htmlFor="policy-max-diff"
                    className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                  >
                    Maximum Difficulty Cap
                  </label>
                  <select
                    id="policy-max-diff"
                    value={selectedPolicy.maxDifficulty}
                    onChange={(e) =>
                      onUpdatePolicy(selectedStudent.id, {
                        ...selectedPolicy,
                        maxDifficulty: Number(e.target.value) as DifficultyLevel,
                      })
                    }
                    className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-2 text-xs font-semibold text-stone-900 dark:text-stone-100"
                  >
                    <option value={1}>Level 1 (Foundation Only)</option>
                    <option value={2}>Level 2 (Up to Developing)</option>
                    <option value={3}>Level 3 (Full Range)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="policy-override-concept"
                    className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                  >
                    Override Recommended Concept
                  </label>
                  <select
                    id="policy-override-concept"
                    value={selectedPolicy.overrideRecommendation ?? ''}
                    onChange={(e) =>
                      onUpdatePolicy(selectedStudent.id, {
                        ...selectedPolicy,
                        overrideRecommendation: e.target.value
                          ? (e.target.value as ConceptId)
                          : '',
                      })
                    }
                    className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-2 text-xs font-semibold text-stone-900 dark:text-stone-100"
                  >
                    <option value="">Automatic (Adaptive Engine)</option>
                    {CONCEPT_LIST.map((c) => (
                      <option key={c.id} value={c.id}>
                        Force: {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Allowed Subjects Checkboxes */}
              <div className="space-y-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Allowed Subjects for AI Tutor
                </p>
                <div className="flex flex-wrap gap-3">
                  {SUBJECT_OPTIONS.map((subj) => {
                    const checked = selectedPolicy.allowedSubjects.includes(subj);
                    return (
                      <label
                        key={subj}
                        className="inline-flex items-center gap-1.5 text-xs text-stone-700 dark:text-stone-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const nextSubjects = e.target.checked
                              ? Array.from(new Set([...selectedPolicy.allowedSubjects, subj]))
                              : selectedPolicy.allowedSubjects.filter((s) => s !== subj);
                            onUpdatePolicy(selectedStudent.id, {
                              ...selectedPolicy,
                              allowedSubjects: nextSubjects,
                            });
                          }}
                          className="accent-indigo-700 rounded"
                        />
                        {subj}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Teacher Note */}
              <div className="space-y-1.5">
                <label
                  htmlFor="teacher-note-input"
                  className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
                >
                  Visible Teacher Note (shown on student dashboard)
                </label>
                <input
                  id="teacher-note-input"
                  type="text"
                  value={selectedPolicy.teacherNote}
                  onChange={(e) =>
                    onUpdatePolicy(selectedStudent.id, {
                      ...selectedPolicy,
                      teacherNote: e.target.value,
                    })
                  }
                  placeholder="e.g., Focus on visual fraction bars before multi-step word problems."
                  maxLength={240}
                  className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2 text-xs text-stone-900 dark:text-stone-100"
                />
              </div>

              {/* Reset Student Assessments */}
              <div className="pt-3 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Changes save and enforce immediately
                </span>

                {confirmResetId === selectedStudent.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetStudentProgress(selectedStudent.id);
                        setConfirmResetId(null);
                      }}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetId(null)}
                      className="rounded-lg px-2.5 py-1.5 text-xs text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetId(selectedStudent.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset {selectedStudent.nickname}’s Assessments
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Right: Class Concept Chart & Top Misconceptions */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="font-display text-base font-bold text-stone-900 dark:text-white">
                Average Mastery by Concept
              </h2>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classChartData} margin={{ top: 6, right: 8, left: -20, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d6d3d1" opacity={0.35} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="AverageMastery" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h2 className="font-display text-base font-bold text-stone-900 dark:text-white">
                Most Common Class Misconceptions
              </h2>
            </div>
            {topMisconceptions.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                No recurring misconceptions recorded yet.
              </p>
            ) : (
              <ul className="space-y-2 text-xs">
                {topMisconceptions.map(([tag, count]) => (
                  <li
                    key={tag}
                    className="flex items-start justify-between gap-3 pb-2 border-b border-stone-100 dark:border-stone-800 last:border-b-0 last:pb-0"
                  >
                    <span className="text-stone-700 dark:text-stone-200">{tag}</span>
                    <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400 shrink-0">
                      {count}x
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
