import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Brain,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  CONCEPTS,
  DIAGNOSTIC_QUESTION_IDS,
  REASSESSMENT_QUESTION_IDS,
  VALIDATED_QUESTION_BANK,
} from '../data/curriculum';
import {
  checkQuestionAnswer,
  evaluateAssessmentDeterministic,
  identifyMisconception,
} from '../lib/adaptiveEngine';
import type {
  AssessmentSnapshot,
  AttemptRecord,
  ConceptId,
  DiagnosticReport,
  MathQuestion,
  StudentProfile,
  TeacherPolicy,
} from '../types/learning';
import { MathFormula } from './MathText';

interface DiagnosticAssessmentProps {
  profile: StudentProfile;
  policy: TeacherPolicy;
  mode: 'diagnostic' | 'reassessment';
  onModeChange: (nextMode: 'diagnostic' | 'reassessment') => void;
  onCompleteAssessment: (snapshot: AssessmentSnapshot) => void;
  onStartConceptLearning: (conceptId: ConceptId, targetTab: 'tutor' | 'practice') => void;
}

export function DiagnosticAssessment({
  profile,
  policy,
  mode,
  onModeChange,
  onCompleteAssessment,
  onStartConceptLearning,
}: DiagnosticAssessmentProps) {
  const questionIds = mode === 'diagnostic' ? DIAGNOSTIC_QUESTION_IDS : REASSESSMENT_QUESTION_IDS;
  const questions: MathQuestion[] = questionIds
    .map((id) => VALIDATED_QUESTION_BANK.find((q) => q.id === id))
    .filter((q): q is MathQuestion => Boolean(q));

  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [studentExplanation, setStudentExplanation] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [questionStartMs, setQuestionStartMs] = useState(() => Date.now());
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [completedSnapshot, setCompletedSnapshot] = useState<AssessmentSnapshot | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const existingOfMode = [...profile.assessments].reverse().find((a) => a.type === mode);
  const hasInitialDiagnostic = profile.assessments.some((a) => a.type === 'diagnostic');

  const startFresh = () => {
    setStarted(true);
    setCurrentIndex(0);
    setSelectedAnswer('');
    setStudentExplanation('');
    setShowHint(false);
    setAttempts([]);
    setCompletedSnapshot(null);
    setAnalysisError(null);
    setQuestionStartMs(Date.now());
  };

  const currentQuestion = questions[currentIndex];
  const localizedPrompt =
    currentQuestion?.localizedPrompts?.[profile.preferredLanguage] ?? currentQuestion?.prompt;
  const localizedHint =
    currentQuestion?.localizedHints?.[profile.preferredLanguage] ?? currentQuestion?.hint;

  const handleNext = async () => {
    if (!currentQuestion || !selectedAnswer.trim()) return;

    const correct = checkQuestionAnswer(currentQuestion, selectedAnswer);
    const misconceptionTag = identifyMisconception(currentQuestion, selectedAnswer);

    const record: AttemptRecord = {
      id: `att-${Date.now()}-${currentIndex}`,
      questionId: currentQuestion.id,
      conceptId: currentQuestion.conceptId,
      difficulty: currentQuestion.difficulty,
      studentAnswer: selectedAnswer.trim(),
      studentExplanation: studentExplanation.trim() || undefined,
      correct,
      usedHint: showHint,
      responseTimeMs: Math.max(500, Date.now() - questionStartMs),
      misconceptionTag,
      verifiedForMastery: true,
      timestamp: new Date().toISOString(),
    };

    const nextAttempts = [...attempts, record];
    setAttempts(nextAttempts);

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer('');
      setStudentExplanation('');
      setShowHint(false);
      setQuestionStartMs(Date.now());
      return;
    }

    // Final question completed: compute deterministic scores FIRST, then ask Gemini to synthesize learning-gap report
    setAnalyzing(true);
    setAnalysisError(null);
    const snapshot = evaluateAssessmentDeterministic(mode, profile.preferredLanguage, nextAttempts);

    try {
      const res = await fetch('/api/ai/diagnostic-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade: profile.grade,
          language: profile.preferredLanguage,
          overallAccuracy: snapshot.overallAccuracy,
          conceptAccuracy: snapshot.conceptAccuracy,
          identifiedMisconceptions: snapshot.identifiedMisconceptions,
          hintCount: snapshot.hintCount,
          maxDifficulty: policy.maxDifficulty,
        }),
      });
      if (res.ok) {
        const aiReport = (await res.json()) as DiagnosticReport;
        snapshot.aiReport = aiReport;
      } else {
        setAnalysisError('Deterministic scores were recorded, but Gemini analysis returned an error.');
      }
    } catch {
      setAnalysisError('Offline mode: deterministic scores recorded while Gemini was unreachable.');
    } finally {
      setAnalyzing(false);
      setCompletedSnapshot(snapshot);
      setStarted(false);
      onCompleteAssessment(snapshot);
    }
  };

  const activeReportSnapshot = completedSnapshot || (!started ? existingOfMode ?? null : null);

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
            Validated Class 6–8 Math Bank · Deterministic Scoring + Gemini Gap Analysis
          </p>
          <h1 className="font-display text-2xl font-bold text-stone-900 dark:text-white">
            {mode === 'diagnostic' ? 'Initial Diagnostic Assessment' : 'Comparable Reassessment'}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300">
            {mode === 'diagnostic'
              ? 'Identifies your exact strengths, weak concepts, and misconception patterns across 6 validated questions.'
              : 'Measures genuine learning growth using parallel questions comparable to your initial diagnostic.'}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-stone-100 dark:bg-stone-800 self-start shrink-0">
          <button
            type="button"
            onClick={() => {
              onModeChange('diagnostic');
              setStarted(false);
              setCompletedSnapshot(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'diagnostic'
                ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            Initial Diagnostic
          </button>
          <button
            type="button"
            onClick={() => {
              onModeChange('reassessment');
              setStarted(false);
              setCompletedSnapshot(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              mode === 'reassessment'
                ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            Reassessment {!hasInitialDiagnostic ? '(Recommended after practice)' : ''}
          </button>
        </div>
      </div>

      {/* Active Question View */}
      {started && !analyzing && currentQuestion && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
            <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              Question {currentIndex + 1} of {questions.length} ·{' '}
              {CONCEPTS[currentQuestion.conceptId].title}
            </span>
            <span className="font-mono text-xs tabular-nums text-stone-500 dark:text-stone-400">
              Level {currentQuestion.difficulty} · Verified Bank
            </span>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white leading-snug">
              {localizedPrompt}
            </h2>
            {profile.preferredLanguage !== 'en' && (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                English reference: {currentQuestion.prompt}
              </p>
            )}
            {currentQuestion.latex && (
              <div className="rounded-xl bg-[#FAF7F2] dark:bg-stone-950 border border-stone-200 dark:border-stone-800 p-4 text-center">
                <MathFormula latex={currentQuestion.latex} block />
              </div>
            )}
          </div>

          {/* Options or Numerical Input */}
          {currentQuestion.options ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Answer choices">
              {currentQuestion.options.map((opt) => {
                const chosen = selectedAnswer === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    onClick={() => setSelectedAnswer(opt)}
                    className={`rounded-xl border px-4 py-3.5 text-left text-sm font-semibold transition-colors ${
                      chosen
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200'
                        : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1.5">
              <label
                htmlFor="diag-numeric-input"
                className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
              >
                Your Answer
              </label>
              <input
                id="diag-numeric-input"
                type="text"
                value={selectedAnswer}
                onChange={(e) => setSelectedAnswer(e.target.value)}
                placeholder="Type your numerical answer..."
                className="w-full max-w-xs rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-4 py-2.5 text-sm font-mono text-stone-900 dark:text-stone-100"
              />
            </div>
          )}

          {/* Optional Student Reasoning Note */}
          <div className="space-y-1.5">
            <label
              htmlFor="student-thinking-note"
              className="block text-xs font-medium text-stone-600 dark:text-stone-400"
            >
              Optional: Briefly explain how you solved it (helps detect misconceptions)
            </label>
            <input
              id="student-thinking-note"
              type="text"
              value={studentExplanation}
              onChange={(e) => setStudentExplanation(e.target.value)}
              placeholder="e.g., I added top numbers and bottom numbers separately..."
              maxLength={180}
              className="w-full rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF7F2]/60 dark:bg-stone-950 px-3.5 py-2 text-xs text-stone-800 dark:text-stone-200"
            />
          </div>

          {/* Hint & Submit Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
            >
              <HelpCircle className="h-4 w-4" />
              {showHint ? 'Hint shown (tracked for support)' : 'Need a hint?'}
            </button>

            <button
              type="button"
              disabled={!selectedAnswer.trim()}
              onClick={() => void handleNext()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-50 transition-colors"
            >
              {currentIndex + 1 === questions.length ? 'Finish & Analyze Gaps' : 'Next Question'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {showHint && (
            <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3.5 text-xs text-amber-950 dark:text-amber-200">
              <strong className="font-semibold">Hint: </strong>
              {localizedHint}
            </div>
          )}
        </div>
      )}

      {/* Analyzing Loader */}
      {analyzing && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-10 text-center space-y-3">
          <Loader2 className="h-8 w-8 text-indigo-600 dark:text-indigo-400 animate-spin mx-auto" />
          <h2 className="font-display text-lg font-bold text-stone-900 dark:text-white">
            Scoring responses &amp; generating Gemini learning-gap report...
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Objective scores are computed deterministically; Gemini is analyzing observed
            misconception evidence in your selected language.
          </p>
        </div>
      )}

      {/* Pre-Start Call to Action (when not running and no result yet) */}
      {!started && !analyzing && !activeReportSnapshot && (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-8 space-y-5">
          <div className="flex items-start gap-4">
            <div className="h-11 w-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center shrink-0">
              <Brain className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-bold text-stone-900 dark:text-white">
                {mode === 'diagnostic'
                  ? 'Discover your exact starting point in 3 minutes'
                  : 'Measure your improvement with a comparable reassessment'}
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300 max-w-2xl">
                Take 6 validated Class 6–8 questions covering Fractions, Integers, Decimals &amp;
                Percentages, Linear Equations, and Geometry. Take your time—slow response times are
                never penalized.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={startFresh}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800 transition-colors"
          >
            Start {mode === 'diagnostic' ? 'Diagnostic Assessment' : 'Reassessment'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Completed / Saved Structured Report */}
      {!started && !analyzing && activeReportSnapshot && (
        <div className="space-y-6">
          {analysisError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/40 p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{analysisError}</span>
            </div>
          )}

          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
              <div className="space-y-1">
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {activeReportSnapshot.type === 'diagnostic'
                    ? 'Initial Diagnostic Report'
                    : 'Reassessment Report'}{' '}
                  · {new Date(activeReportSnapshot.timestamp).toLocaleString()} ·{' '}
                  {activeReportSnapshot.aiReport?.source === 'live-ai'
                    ? `Gemini (${activeReportSnapshot.aiReport.modelUsed})`
                    : 'Deterministic Offline Report'}
                </p>
                <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-white">
                  Objective Score: {activeReportSnapshot.overallAccuracy}% (
                  {activeReportSnapshot.correctCount}/{activeReportSnapshot.totalQuestions} correct)
                </h2>
              </div>

              <button
                type="button"
                onClick={startFresh}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retake {mode === 'diagnostic' ? 'Diagnostic' : 'Reassessment'}
              </button>
            </div>

            {activeReportSnapshot.aiReport && (
              <>
                <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-200">
                  {activeReportSnapshot.aiReport.summary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50 p-4 space-y-2">
                    <h3 className="text-xs font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      Strong Concepts (Evidence-Backed)
                    </h3>
                    <ul className="text-sm text-stone-800 dark:text-stone-200 space-y-1 list-disc pl-4">
                      {activeReportSnapshot.aiReport.strongConcepts.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 p-4 space-y-2">
                    <h3 className="text-xs font-semibold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4" />
                      Identified Learning Gaps
                    </h3>
                    <ul className="text-sm text-stone-800 dark:text-stone-200 space-y-1 list-disc pl-4">
                      {activeReportSnapshot.aiReport.weakConcepts.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {activeReportSnapshot.aiReport.suspectedMisconceptions.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="font-display text-base font-bold text-stone-900 dark:text-white">
                      Suspected Misconceptions &amp; Assessment Evidence
                    </h3>
                    <div className="space-y-2">
                      {activeReportSnapshot.aiReport.suspectedMisconceptions.map((m, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF7F2] dark:bg-stone-950/60 p-4 space-y-1"
                        >
                          <p className="text-sm font-semibold text-stone-900 dark:text-white">
                            {m.concept}: {m.misconception}
                          </p>
                          <p className="text-xs text-stone-600 dark:text-stone-400">
                            Evidence: {m.evidence}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <h3 className="font-display text-base font-bold text-stone-900 dark:text-white">
                    Recommended Learning Sequence (Suggested Start: Level{' '}
                    {activeReportSnapshot.aiReport.suggestedDifficulty})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeReportSnapshot.aiReport.recommendedSequence.map((step) => (
                      <div
                        key={`${step.step}-${step.conceptId}`}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-stone-900 dark:text-white">
                            {step.step}. {step.title} · Level {step.suggestedDifficulty}
                          </p>
                          <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                            {step.reason}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onStartConceptLearning(step.conceptId, 'tutor')}
                            className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800 transition-colors"
                          >
                            Teach in {profile.preferredLanguage.toUpperCase()}
                          </button>
                          <button
                            type="button"
                            onClick={() => onStartConceptLearning(step.conceptId, 'practice')}
                            className="rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
                          >
                            Practice
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-stone-500 dark:text-stone-400 pt-3 border-t border-stone-200 dark:border-stone-800">
                  {activeReportSnapshot.aiReport.disclaimer}
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
