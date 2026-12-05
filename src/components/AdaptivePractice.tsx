import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { CONCEPTS, CONCEPT_LIST } from '../data/curriculum';
import {
  checkQuestionAnswer,
  getMasteryTier,
  identifyMisconception,
  selectNextAdaptiveQuestion,
} from '../lib/adaptiveEngine';
import type {
  AdaptiveDecision,
  AttemptRecord,
  ConceptId,
  MathQuestion,
  StudentProfile,
  TeacherPolicy,
} from '../types/learning';
import { MathFormula } from './MathText';

interface AdaptivePracticeProps {
  profile: StudentProfile;
  policy: TeacherPolicy;
  activeConceptId: ConceptId;
  onChangeConcept: (cid: ConceptId) => void;
  onRecordAttempt: (attempt: AttemptRecord) => AdaptiveDecision;
  autoGenerateAi?: boolean;
  onConsumeAutoGenerate?: () => void;
  onAskTutorAboutConcept: (conceptId: ConceptId) => void;
}

export function AdaptivePractice({
  profile,
  policy,
  activeConceptId,
  onChangeConcept,
  onRecordAttempt,
  autoGenerateAi = false,
  onConsumeAutoGenerate,
  onAskTutorAboutConcept,
}: AdaptivePracticeProps) {
  const mastery = profile.mastery[activeConceptId];
  const recentIds = profile.practiceHistory.slice(-8).map((h) => h.questionId);

  const [currentQuestion, setCurrentQuestion] = useState<MathQuestion>(() =>
    selectNextAdaptiveQuestion(activeConceptId, mastery, policy, recentIds)
  );
  const [aiQueue, setAiQueue] = useState<MathQuestion[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [questionStartMs, setQuestionStartMs] = useState(() => Date.now());
  const [submittedResult, setSubmittedResult] = useState<{
    correct: boolean;
    decision: AdaptiveDecision;
    misconception?: string;
  } | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);

  // When concept or teacher maxDifficulty changes, refresh validated adaptive question
  useEffect(() => {
    const nextQ = selectNextAdaptiveQuestion(
      activeConceptId,
      profile.mastery[activeConceptId],
      policy,
      profile.practiceHistory.slice(-8).map((h) => h.questionId)
    );
    setCurrentQuestion(nextQ);
    setAiQueue([]);
    setSelectedAnswer('');
    setShowHint(false);
    setSubmittedResult(null);
    setQuestionStartMs(Date.now());
  }, [activeConceptId, policy.maxDifficulty]);

  const handleGenerateAiPractice = async () => {
    setGeneratingAi(true);
    setAiError(null);
    setAiNote(null);
    try {
      const mistakes = Object.keys(profile.mastery[activeConceptId].misconceptionCounts).slice(0, 4);
      const res = await fetch('/api/ai/practice-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade: profile.grade,
          language: profile.preferredLanguage,
          conceptId: activeConceptId,
          difficulty: Math.min(profile.mastery[activeConceptId].currentDifficulty, policy.maxDifficulty),
          masteryScore: profile.mastery[activeConceptId].score,
          recentMistakes: mistakes,
          maxDifficulty: policy.maxDifficulty,
          count: 2,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Could not generate AI practice right now. Validated bank remains available.');
        return;
      }
      const generated = (data.questions || []) as MathQuestion[];
      if (generated.length === 0) {
        setAiError('Generated questions did not pass uniqueness validation. Staying on validated bank.');
        return;
      }
      setCurrentQuestion(generated[0]);
      setAiQueue(generated.slice(1));
      setSelectedAnswer('');
      setShowHint(false);
      setSubmittedResult(null);
      setQuestionStartMs(Date.now());
      setAiNote(data.recommendationReason || data.note || null);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Network error generating practice.');
    } finally {
      setGeneratingAi(false);
    }
  };

  useEffect(() => {
    if (autoGenerateAi) {
      onConsumeAutoGenerate?.();
      void handleGenerateAiPractice();
    }
  }, [autoGenerateAi]);

  const handleSubmit = () => {
    if (!selectedAnswer.trim() || submittedResult) return;
    const correct = checkQuestionAnswer(currentQuestion, selectedAnswer);
    const misconception = identifyMisconception(currentQuestion, selectedAnswer);

    const attempt: AttemptRecord = {
      id: `prac-${Date.now()}`,
      questionId: currentQuestion.id,
      conceptId: currentQuestion.conceptId,
      difficulty: currentQuestion.difficulty,
      studentAnswer: selectedAnswer.trim(),
      correct,
      usedHint: showHint,
      responseTimeMs: Math.max(400, Date.now() - questionStartMs),
      misconceptionTag: misconception,
      verifiedForMastery: currentQuestion.verified,
      timestamp: new Date().toISOString(),
    };

    const decision = onRecordAttempt(attempt);
    setSubmittedResult({ correct, decision, misconception });
  };

  const handleNextQuestion = () => {
    if (aiQueue.length > 0) {
      const [nextAi, ...rest] = aiQueue;
      setCurrentQuestion(nextAi);
      setAiQueue(rest);
    } else {
      const updatedMastery = profile.mastery[activeConceptId];
      const nextQ = selectNextAdaptiveQuestion(
        activeConceptId,
        updatedMastery,
        policy,
        [...profile.practiceHistory.slice(-8).map((h) => h.questionId), currentQuestion.id]
      );
      setCurrentQuestion(nextQ);
    }
    setSelectedAnswer('');
    setShowHint(false);
    setSubmittedResult(null);
    setQuestionStartMs(Date.now());
  };

  const localizedPrompt =
    currentQuestion.localizedPrompts?.[profile.preferredLanguage] ?? currentQuestion.prompt;
  const localizedHint =
    currentQuestion.localizedHints?.[profile.preferredLanguage] ?? currentQuestion.hint;
  const effectiveDiff = Math.min(mastery.currentDifficulty, policy.maxDifficulty);

  return (
    <div className="space-y-6">
      {/* Adaptive Header Bar */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <span>Adaptive Practice Engine</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums font-semibold text-indigo-700 dark:text-indigo-300">
              Mastery {mastery.score}% ({getMasteryTier(mastery.score, mastery.attempts)})
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Level {effectiveDiff} (Teacher Cap: L{policy.maxDifficulty})
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-stone-900 dark:text-white">
            {CONCEPTS[activeConceptId].title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="sr-only" htmlFor="practice-concept-select">
            Select Practice Concept
          </label>
          <select
            id="practice-concept-select"
            value={activeConceptId}
            onChange={(e) => onChangeConcept(e.target.value as ConceptId)}
            className="rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100"
          >
            {CONCEPT_LIST.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({profile.mastery[c.id].score}%)
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={generatingAi}
            onClick={() => void handleGenerateAiPractice()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {generatingAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {generatingAi ? 'Generating...' : 'Generate AI Practice'}
          </button>
        </div>
      </div>

      {aiError && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{aiError}</span>
        </div>
      )}

      {aiNote && currentQuestion.source === 'ai-generated' && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-3.5 text-xs text-indigo-900 dark:text-indigo-200">
          <strong className="font-semibold">AI-Generated Exploratory Practice: </strong>
          {aiNote} (Validated for structure &amp; unique options; does not alter formal mastery scores.)
        </div>
      )}

      {/* Question Card */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400 border-b border-stone-200 dark:border-stone-800 pb-3.5">
          <span>
            {currentQuestion.source === 'validated-bank'
              ? 'Verified Class 6–8 Bank (Counts toward formal mastery)'
              : 'AI-Generated Guided Practice (Exploratory — does not alter formal mastery)'}
          </span>
          <span className="font-mono tabular-nums">
            Difficulty Level {currentQuestion.difficulty} · Streak: {mastery.consecutiveCorrect}✓
          </span>
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-white leading-snug">
            {localizedPrompt}
          </h2>
          {currentQuestion.source === 'validated-bank' && profile.preferredLanguage !== 'en' && (
            <p className="text-xs text-stone-500 dark:text-stone-400">
              English: {currentQuestion.prompt}
            </p>
          )}
          {currentQuestion.latex && (
            <div className="rounded-xl bg-[#FAF7F2] dark:bg-stone-950 border border-stone-200 dark:border-stone-800 p-4 text-center">
              <MathFormula latex={currentQuestion.latex} block />
            </div>
          )}
        </div>

        {/* Answer Input */}
        {currentQuestion.options && currentQuestion.options.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Practice options">
            {currentQuestion.options.map((opt) => {
              const isSelected = selectedAnswer === opt;
              const isCorrectChoice =
                submittedResult && opt.toLowerCase() === currentQuestion.correctAnswer.toLowerCase();
              const isWrongSelected = submittedResult && isSelected && !submittedResult.correct;

              return (
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={Boolean(submittedResult)}
                  onClick={() => setSelectedAnswer(opt)}
                  className={`rounded-xl border px-4 py-3.5 text-left text-sm font-semibold transition-colors ${
                    isCorrectChoice
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200'
                      : isWrongSelected
                        ? 'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-200'
                        : isSelected
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-indigo-200'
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
              htmlFor="practice-text-answer"
              className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
            >
              Enter your answer
            </label>
            <input
              id="practice-text-answer"
              type="text"
              disabled={Boolean(submittedResult)}
              value={selectedAnswer}
              onChange={(e) => setSelectedAnswer(e.target.value)}
              placeholder="Type your answer..."
              className="w-full max-w-sm rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-4 py-2.5 text-sm font-mono text-stone-900 dark:text-stone-100"
            />
          </div>
        )}

        {/* Hint & Action Row */}
        {!submittedResult ? (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
            >
              <HelpCircle className="h-4 w-4" />
              {showHint ? 'Hint unlocked' : 'Show step-by-step hint'}
            </button>

            <button
              type="button"
              disabled={!selectedAnswer.trim()}
              onClick={handleSubmit}
              className="rounded-xl bg-indigo-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-50 transition-colors"
            >
              Check Answer
            </button>
          </div>
        ) : (
          <div className="space-y-4 pt-4 border-t border-stone-200 dark:border-stone-800">
            <div
              className={`rounded-xl border p-4 space-y-2 ${
                submittedResult.correct
                  ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/60 dark:bg-emerald-950/30'
                  : 'border-amber-200 bg-amber-50/80 dark:border-amber-900/60 dark:bg-amber-950/30'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold flex items-center gap-2 text-stone-900 dark:text-white">
                  {submittedResult.correct ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  )}
                  {submittedResult.correct
                    ? 'Correct!'
                    : `Not quite — Correct answer: ${currentQuestion.correctAnswer}`}
                </p>
                <span className="font-mono text-xs tabular-nums font-semibold text-stone-700 dark:text-stone-300">
                  Mastery {submittedResult.decision.previousMastery}% →{' '}
                  {submittedResult.decision.newMastery}%
                </span>
              </div>

              <p className="text-xs leading-relaxed text-stone-700 dark:text-stone-200">
                {currentQuestion.explanation}
              </p>

              {/* Explicit Adaptive Decision Explanation */}
              <div className="pt-2 border-t border-stone-200/70 dark:border-stone-800 flex items-start gap-2 text-xs text-indigo-900 dark:text-indigo-200">
                <TrendingUp className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <strong className="font-semibold">Adaptive Engine Decision: </strong>
                  {submittedResult.decision.humanExplanation}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {!submittedResult.correct ? (
                <button
                  type="button"
                  onClick={() => onAskTutorAboutConcept(activeConceptId)}
                  className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                >
                  Ask AI Tutor to explain this mistake →
                </button>
              ) : (
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  Next question will automatically load at Level{' '}
                  {Math.min(submittedResult.decision.newDifficulty, policy.maxDifficulty)}.
                </span>
              )}

              <button
                type="button"
                onClick={handleNextQuestion}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 transition-colors"
              >
                Next Adaptive Question
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {showHint && !submittedResult && (
          <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3.5 text-xs text-amber-950 dark:text-amber-200">
            <strong className="font-semibold">Hint: </strong>
            {localizedHint}
          </div>
        )}
      </div>
    </div>
  );
}
