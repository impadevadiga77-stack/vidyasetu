import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Compass,
  Flame,
  HelpCircle,
  MessageSquare,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CONCEPTS, CONCEPT_LIST, SUPPORTED_LANGUAGES } from '../data/curriculum';
import {
  computeLearningImpact,
  getMasteryTier,
  getRecommendedConcept,
} from '../lib/adaptiveEngine';
import type { ConceptId, StudentProfile, TeacherPolicy } from '../types/learning';
import { ProgressRing } from './ProgressRing';

interface StudentDashboardProps {
  profile: StudentProfile;
  policy: TeacherPolicy;
  onNavigateTab: (tab: 'diagnostic' | 'tutor' | 'practice' | 'translate') => void;
  onFocusConcept: (conceptId: ConceptId, targetTab: 'tutor' | 'practice') => void;
  onOpenReassessment: () => void;
}

export function StudentDashboard({
  profile,
  policy,
  onNavigateTab,
  onFocusConcept,
  onOpenReassessment,
}: StudentDashboardProps) {
  const recommendedConceptId = getRecommendedConcept(profile, policy);
  const recommendedConcept = CONCEPTS[recommendedConceptId];
  const recommendedMastery = profile.mastery[recommendedConceptId];
  const latestDecision =
    [...profile.adaptiveDecisions]
      .reverse()
      .find((d) => d.conceptId === recommendedConceptId) ??
    profile.adaptiveDecisions[profile.adaptiveDecisions.length - 1];

  const impact = computeLearningImpact(profile);
  const langInfo = SUPPORTED_LANGUAGES.find((l) => l.code === profile.preferredLanguage);

  const masteryValues = Object.values(profile.mastery);
  const overallMastery = Math.round(
    masteryValues.reduce((sum, m) => sum + m.score, 0) / masteryValues.length
  );
  const strongTopics = masteryValues.filter(
    (m) => getMasteryTier(m.score, m.attempts) === 'Proficient' || getMasteryTier(m.score, m.attempts) === 'Advanced'
  );
  const weakTopics = masteryValues.filter((m) => m.score < 55).sort((a, b) => a.score - b.score);

  const latestDiagnostic = profile.assessments.find((a) => a.type === 'diagnostic');
  const latestAiReport = [...profile.assessments].reverse().find((a) => a.aiReport)?.aiReport;

  const shortConceptLabel: Record<ConceptId, string> = {
    fractions: 'Fractions',
    integers: 'Integers',
    decimals_percentages: 'Decimals',
    ratios_proportions: 'Ratios',
    linear_equations: 'Equations',
    geometry_angles: 'Geometry',
  };

  const chartData: Array<{ name: string; Before?: number; After?: number; Mastery?: number }> =
    impact.comparable
      ? impact.masteryDeltaByConcept.map((row) => ({
          name: shortConceptLabel[row.conceptId],
          Before: row.before,
          After: row.after,
        }))
      : CONCEPT_LIST.map((c) => ({
          name: shortConceptLabel[c.id],
          Mastery: profile.mastery[c.id].score,
        }));

  const dailyPct = Math.min(
    100,
    Math.round((profile.dailyGoalProgress / Math.max(1, profile.dailyGoalTarget)) * 100)
  );

  return (
    <div className="space-y-8">
      {/* Hero Summary Banner */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Class {profile.grade} · {profile.subject} · {langInfo?.nativeName} ({langInfo?.name})
            {profile.isDemoSeed ? ' · Seeded Demo Profile' : ''}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 dark:text-white">
            Welcome back, {profile.nickname}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300">
            Goal: {profile.learningGoal}
          </p>
          {policy.teacherNote && (
            <p className="text-xs text-indigo-700 dark:text-indigo-300 pt-1">
              Teacher Note: {policy.teacherNote}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onFocusConcept(recommendedConceptId, 'practice')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 transition-colors"
          >
            Continue {recommendedConcept.title.split(' ')[0]}
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('tutor')}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-4 py-2.5 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
          >
            <MessageSquare className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            Ask AI Tutor
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('diagnostic')}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-4 py-2.5 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
          >
            <Brain className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            {latestDiagnostic ? 'Retake / Reassess' : 'Take Diagnostic'}
          </button>
        </div>
      </section>

      {/* Key Activity KPI Strip (Derived strictly from real state) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Overall Mastery"
          value={`${overallMastery}%`}
          detail={`${strongTopics.length} proficient · ${weakTopics.length} need support`}
          icon={<Target className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
        />
        <StatTile
          label="Learning XP"
          value={`${profile.xp} XP`}
          detail={`${profile.practiceHistory.length} recorded practice attempts`}
          icon={<Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        />
        <StatTile
          label="Daily Goal"
          value={`${profile.dailyGoalProgress}/${profile.dailyGoalTarget}`}
          detail={`${dailyPct}% completed today`}
          icon={<Flame className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
        />
        <StatTile
          label="Assessments"
          value={`${profile.assessments.length}`}
          detail={
            impact.comparable
              ? `Impact: ${impact.accuracyDelta >= 0 ? '+' : ''}${impact.accuracyDelta}% accuracy`
              : latestDiagnostic
                ? `Diagnostic: ${latestDiagnostic.overallAccuracy}%`
                : 'Take diagnostic to baseline'
          }
          icon={<TrendingUp className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
        />
      </section>

      {/* EXPLAINABLE AI SECTION: "Why am I learning this?" */}
      <section
        aria-labelledby="why-learning-heading"
        className="rounded-2xl border border-indigo-200 dark:border-indigo-900/70 bg-white dark:bg-stone-900 p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2
                id="why-learning-heading"
                className="font-display text-xl font-bold text-stone-900 dark:text-white"
              >
                Why am I learning this?
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Explainable AI recommendation grounded in your verified assessment and practice
                evidence
              </p>
            </div>
          </div>
          <span className="font-mono text-xs tabular-nums text-indigo-700 dark:text-indigo-300 font-semibold">
            {recommendedConcept.title} · Level{' '}
            {Math.min(recommendedMastery.currentDifficulty, policy.maxDifficulty)} ·{' '}
            {recommendedMastery.score}% Mastery
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                Reason for Selected Concept &amp; Difficulty
              </p>
              <p className="text-sm leading-relaxed text-stone-800 dark:text-stone-200">
                {policy.overrideRecommendation
                  ? `Your teacher specifically assigned ${recommendedConcept.title} as your top priority right now.`
                  : latestDecision?.humanExplanation ||
                    `Recommended based on your lowest mastery score (${recommendedMastery.score}% in ${recommendedConcept.title}).`}
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                Supporting Assessment Evidence
              </p>
              <ul className="space-y-1.5 text-sm text-stone-700 dark:text-stone-300 list-disc pl-5">
                {(latestDecision?.evidence ?? [
                  `Current mastery score: ${recommendedMastery.score}% (${getMasteryTier(recommendedMastery.score, recommendedMastery.attempts)})`,
                  `Verified attempts completed: ${recommendedMastery.attempts}`,
                ]).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
                {Object.entries(recommendedMastery.misconceptionCounts).map(([tag, count]) => (
                  <li key={tag}>
                    Observed misconception ({count}x): {tag}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#FAF7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div>
                <p className="text-xs text-stone-500 dark:text-stone-400">Expected Learning Objective</p>
                <p className="text-sm font-medium text-stone-900 dark:text-stone-100 mt-0.5">
                  {recommendedConcept.learningObjective}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400 pt-2 border-t border-stone-200 dark:border-stone-800">
                <span>Teacher Max Difficulty Cap</span>
                <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                  Level {policy.maxDifficulty}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onFocusConcept(recommendedConceptId, 'tutor')}
                className="flex-1 rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800 transition-colors"
              >
                Learn with AI Tutor
              </button>
              <button
                type="button"
                onClick={() => onFocusConcept(recommendedConceptId, 'practice')}
                className="flex-1 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
              >
                Start Targeted Practice
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Concept Mastery Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-stone-900 dark:text-white">
              Concept Mastery Map
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Foundation (0–39) · Developing (40–69) · Proficient (70–89, ≥3 attempts) · Advanced (90–100)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CONCEPT_LIST.map((concept) => {
            const state = profile.mastery[concept.id];
            const tier = getMasteryTier(state.score, state.attempts);
            const tone =
              tier === 'Advanced' || tier === 'Proficient'
                ? 'emerald'
                : tier === 'Developing'
                  ? 'indigo'
                  : 'amber';
            const nativeTitle = concept.nativeTitles[profile.preferredLanguage];

            return (
              <div
                key={concept.id}
                className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {tier} · Level {Math.min(state.currentDifficulty, policy.maxDifficulty)} ·{' '}
                      {state.attempts} tries
                    </p>
                    <h3 className="font-display text-base font-semibold text-stone-900 dark:text-white">
                      {concept.title}
                    </h3>
                    {nativeTitle && nativeTitle !== concept.title && (
                      <p className="text-xs text-indigo-700 dark:text-indigo-300">{nativeTitle}</p>
                    )}
                  </div>
                  <ProgressRing value={state.score} size={62} strokeWidth={6} tone={tone} />
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={() => onFocusConcept(concept.id, 'practice')}
                    className="flex-1 rounded-lg bg-stone-100 dark:bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                  >
                    Practice
                  </button>
                  <button
                    type="button"
                    onClick={() => onFocusConcept(concept.id, 'tutor')}
                    className="flex-1 rounded-lg border border-stone-200 dark:border-stone-700 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
                  >
                    Ask Tutor
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Learning Impact & Roadmap Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Accuracy & Learning Impact Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">
                {impact.comparable ? 'Measured Learning Impact (Before vs After)' : 'Concept Mastery Overview'}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {impact.comparable
                  ? 'Derived strictly from comparable initial diagnostic and reassessment scores.'
                  : 'Complete both an Initial Diagnostic and a Reassessment to unlock comparable Before-vs-After impact.'}
              </p>
            </div>
            {latestDiagnostic && !impact.comparable && (
              <button
                type="button"
                onClick={onOpenReassessment}
                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
              >
                Take Reassessment
              </button>
            )}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d6d3d1" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                {impact.comparable ? (
                  <>
                    <Legend />
                    <Bar dataKey="Before" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="After" fill="#059669" radius={[6, 6, 0, 0]} />
                  </>
                ) : (
                  <Bar dataKey="Mastery" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {impact.comparable ? (
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-stone-200 dark:border-stone-800 text-center">
              <div>
                <p className="text-xs text-stone-500 dark:text-stone-400">Accuracy Gain</p>
                <p className="font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {impact.accuracyBefore}% → {impact.accuracyAfter}%
                </p>
              </div>
              <div>
                <p className="text-xs text-stone-500 dark:text-stone-400">Repeated Mistakes</p>
                <p className="font-mono text-lg font-bold tabular-nums text-stone-900 dark:text-white">
                  {impact.repeatedMistakesBefore} → {impact.repeatedMistakesAfter}
                </p>
              </div>
              <div>
                <p className="text-xs text-stone-500 dark:text-stone-400">Hint Dependency</p>
                <p className="font-mono text-lg font-bold tabular-nums text-stone-900 dark:text-white">
                  {impact.hintRateBefore}% → {impact.hintRateAfter}%
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-stone-500 dark:text-stone-400 pt-2 border-t border-stone-200 dark:border-stone-800">
              VidyaSetu AI only displays learning improvement deltas when backed by actual
              comparable diagnostic and reassessment results.
            </p>
          )}
        </div>

        {/* Right: Learning Roadmap & Achievements */}
        <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">
                Personalized Learning Roadmap
              </h2>
            </div>

            <ol className="space-y-3">
              {(latestAiReport?.recommendedSequence ??
                [...masteryValues]
                  .sort((a, b) => a.score - b.score)
                  .slice(0, 4)
                  .map((m, idx) => ({
                    step: idx + 1,
                    conceptId: m.conceptId,
                    title: CONCEPTS[m.conceptId].title,
                    reason:
                      m.score < 55
                        ? `Current mastery ${m.score}% — prioritize foundation practice.`
                        : `Current mastery ${m.score}% — consolidate toward Proficient.`,
                    suggestedDifficulty: Math.min(m.currentDifficulty, policy.maxDifficulty),
                  }))).map((item) => (
                <li
                  key={`${item.step}-${item.conceptId}`}
                  className="flex items-start justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800 last:border-b-0 last:pb-0"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-stone-900 dark:text-white">
                      {item.step}. {item.title}
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">{item.reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onFocusConcept(item.conceptId, 'practice')}
                    className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline shrink-0"
                  >
                    L{item.suggestedDifficulty} →
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-300">
              <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>Earned Achievements</span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              {profile.achievements.length > 0
                ? profile.achievements.join(' · ')
                : 'Complete your first diagnostic or practice streak to earn achievements.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function StatTile({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 space-y-1.5">
      <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
        <span>{label}</span>
        {icon}
      </div>
      <p className="font-mono text-2xl font-bold tabular-nums text-stone-900 dark:text-white">
        {value}
      </p>
      <p className="text-xs text-stone-500 dark:text-stone-400 truncate">{detail}</p>
    </div>
  );
}
