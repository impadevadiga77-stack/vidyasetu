import { CONCEPTS, VALIDATED_QUESTION_BANK } from '../data/curriculum.ts';
import type {
  AdaptiveDecision,
  AssessmentSnapshot,
  AttemptRecord,
  ConceptId,
  ConceptMasteryState,
  DifficultyLevel,
  LearningImpactMetrics,
  MasteryTier,
  MathQuestion,
  StudentProfile,
  TeacherPolicy,
} from '../types/learning.ts';

export const MIN_ATTEMPTS_FOR_DECLARED_MASTERY = 3;

export function getMasteryTier(score: number, attempts = MIN_ATTEMPTS_FOR_DECLARED_MASTERY): MasteryTier {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  if (attempts < MIN_ATTEMPTS_FOR_DECLARED_MASTERY && clamped >= 70) {
    // Require multiple assessment responses before declaring Proficient/Advanced mastery
    return 'Developing';
  }
  if (clamped >= 90) return 'Advanced';
  if (clamped >= 70) return 'Proficient';
  if (clamped >= 40) return 'Developing';
  return 'Foundation';
}

export function normalizeAnswer(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/₹|°|°c|km|ml|m|%|pages/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkQuestionAnswer(question: MathQuestion, rawAnswer: string): boolean {
  const norm = normalizeAnswer(rawAnswer);
  if (!norm) return false;
  if (norm === normalizeAnswer(question.correctAnswer)) return true;
  if (question.acceptedAnswers?.some((acc) => normalizeAnswer(acc) === norm)) return true;
  // Numeric equivalence check (e.g. 0.5 == 1/2, 2.25 == 2 1/4)
  const parsedUser = parseNumericOrFraction(norm);
  const parsedCorrect = parseNumericOrFraction(normalizeAnswer(question.correctAnswer));
  if (parsedUser !== null && parsedCorrect !== null && Math.abs(parsedUser - parsedCorrect) < 1e-6) {
    return true;
  }
  return false;
}

export function parseNumericOrFraction(str: string): number | null {
  const cleaned = str.trim();
  if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return Number(cleaned);
  }
  const mixedMatch = cleaned.match(/^(-?\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (den === 0) return null;
    return whole >= 0 ? whole + num / den : whole - num / den;
  }
  const fracMatch = cleaned.match(/^(-?\d+)\/(-?\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den === 0) return null;
    return num / den;
  }
  return null;
}

export function identifyMisconception(question: MathQuestion, studentAnswer: string): string | undefined {
  if (checkQuestionAnswer(question, studentAnswer)) return undefined;
  const direct = question.misconceptionByOption?.[studentAnswer];
  if (direct) return direct;
  const normalizedKey = Object.keys(question.misconceptionByOption ?? {}).find(
    (k) => normalizeAnswer(k) === normalizeAnswer(studentAnswer)
  );
  if (normalizedKey && question.misconceptionByOption) {
    return question.misconceptionByOption[normalizedKey];
  }
  return question.defaultMisconception;
}

export interface AdaptiveUpdateResult {
  updatedMastery: ConceptMasteryState;
  decision: AdaptiveDecision;
  xpAwarded: number;
}

/**
 * Genuine deterministic adaptive learning update.
 * Rules enforced:
 * - Unverified AI-generated questions do NOT modify formal mastery scores.
 * - Independent correct: +12 mastery.
 * - Hint-assisted correct: +5 mastery.
 * - Incorrect: -10 mastery.
 * - Two consecutive correct answers increase difficulty (up to teacherPolicy.maxDifficulty).
 * - Two consecutive incorrect answers trigger remedial teaching & step down difficulty.
 * - Repeated misconceptions (>= 2) trigger prerequisite practice if a prerequisite exists.
 * - Slow responseTimeMs alone is NEVER penalized.
 */
export function applyAdaptiveAttempt(
  current: ConceptMasteryState,
  attempt: AttemptRecord,
  policy: TeacherPolicy
): AdaptiveUpdateResult {
  const conceptDef = CONCEPTS[current.conceptId];
  const prevScore = current.score;
  const prevDiff = current.currentDifficulty;
  const now = attempt.timestamp || new Date().toISOString();

  // Do not count unverified AI-generated questions toward formal mastery scores
  if (!attempt.verifiedForMastery) {
    return {
      updatedMastery: {
        ...current,
        lastUpdated: now,
      },
      decision: {
        id: `dec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        conceptId: current.conceptId,
        previousDifficulty: prevDiff,
        newDifficulty: Math.min(prevDiff, policy.maxDifficulty) as DifficultyLevel,
        previousMastery: prevScore,
        newMastery: prevScore,
        action: 'maintain',
        humanExplanation:
          'Practice attempt recorded for learning feedback. Unverified AI-generated items do not alter your formal mastery score.',
        evidence: ['Item marked as exploratory practice (unverified for formal mastery)'],
        recommendedConceptId: current.conceptId,
      },
      xpAwarded: attempt.correct ? 5 : 2,
    };
  }

  let delta = 0;
  if (attempt.correct) {
    delta = attempt.usedHint ? 5 : 12;
  } else {
    delta = -10;
  }

  const nextScore = Math.max(0, Math.min(100, prevScore + delta));
  const nextAttempts = current.attempts + 1;
  const nextCorrectCount = current.correctCount + (attempt.correct ? 1 : 0);
  const nextHintAssistedCount = current.hintAssistedCount + (attempt.correct && attempt.usedHint ? 1 : 0);
  const nextConsecutiveCorrect = attempt.correct ? current.consecutiveCorrect + 1 : 0;
  const nextConsecutiveIncorrect = attempt.correct ? 0 : current.consecutiveIncorrect + 1;

  const nextMisconceptionCounts = { ...current.misconceptionCounts };
  if (!attempt.correct && attempt.misconceptionTag) {
    nextMisconceptionCounts[attempt.misconceptionTag] =
      (nextMisconceptionCounts[attempt.misconceptionTag] ?? 0) + 1;
  }

  let newDifficulty: DifficultyLevel = Math.min(prevDiff, policy.maxDifficulty) as DifficultyLevel;
  let remedialMode = current.remedialMode;
  let action: AdaptiveDecision['action'] = 'maintain';
  let recommendedConceptId: ConceptId = current.conceptId;
  const evidence: string[] = [];
  let humanExplanation = '';

  const repeatedMisconceptionEntry = Object.entries(nextMisconceptionCounts).find(([, count]) => count >= 2);

  if (!attempt.correct && repeatedMisconceptionEntry && conceptDef.prerequisiteId && nextConsecutiveIncorrect >= 2) {
    // Repeated misconception -> prerequisite practice + remedial teaching
    newDifficulty = 1;
    remedialMode = true;
    action = 'prerequisite_practice';
    recommendedConceptId = conceptDef.prerequisiteId;
    const [tag, count] = repeatedMisconceptionEntry;
    const prereqTitle = CONCEPTS[conceptDef.prerequisiteId].title;
    evidence.push(`Repeated misconception (${count}x): ${tag}`);
    evidence.push(`Consecutive incorrect answers: ${nextConsecutiveIncorrect}`);
    evidence.push(`Mastery adjusted from ${prevScore}% to ${nextScore}%`);
    humanExplanation = `We recommend reviewing ${prereqTitle} alongside Foundation-level ${conceptDef.title} because ${count} answers showed "${tag}".`;
  } else if (nextConsecutiveIncorrect >= 2) {
    // Two consecutive incorrect answers -> remedial teaching
    newDifficulty = Math.max(1, prevDiff - 1) as DifficultyLevel;
    remedialMode = true;
    action = 'remedial_teaching';
    const reasonTag = attempt.misconceptionTag || 'core concept steps';
    evidence.push(`Two consecutive incorrect answers in ${conceptDef.title}`);
    evidence.push(`Observed misconception: ${reasonTag}`);
    evidence.push(`Mastery adjusted from ${prevScore}% to ${nextScore}%`);
    humanExplanation = `You are receiving Level ${newDifficulty} ${conceptDef.title} questions with guided remedial support because your previous two answers indicate ${reasonTag.toLowerCase()}.`;
  } else if (nextConsecutiveCorrect >= 2 && !attempt.usedHint) {
    // Two consecutive independent correct answers -> increase difficulty (respecting teacher cap)
    remedialMode = false;
    if (prevDiff < policy.maxDifficulty && prevDiff < 3) {
      newDifficulty = (prevDiff + 1) as DifficultyLevel;
      action = 'increase_difficulty';
      evidence.push(`2 consecutive independent correct answers at Level ${prevDiff}`);
      evidence.push(`Mastery increased from ${prevScore}% to ${nextScore}% (${getMasteryTier(nextScore, nextAttempts)})`);
      humanExplanation = `Difficulty stepped up from Level ${prevDiff} to Level ${newDifficulty} in ${conceptDef.title} because you answered two consecutive questions correctly without hints.`;
    } else if (prevDiff >= policy.maxDifficulty && prevDiff < 3) {
      newDifficulty = policy.maxDifficulty;
      action = 'capped_by_teacher';
      evidence.push(`2 consecutive independent correct answers achieved`);
      evidence.push(`Teacher policy caps maximum difficulty at Level ${policy.maxDifficulty}`);
      humanExplanation = `Great work answering two questions in a row! Difficulty remains at Level ${policy.maxDifficulty} per your teacher's classroom setting.`;
    } else {
      newDifficulty = 3;
      action = 'maintain';
      evidence.push(`Strong performance maintained at Level 3 (Advanced practice)`);
      evidence.push(`Mastery is now ${nextScore}% across ${nextAttempts} verified responses`);
      humanExplanation = `You are maintaining strong accuracy at Level 3 in ${conceptDef.title}. Mastery is now ${nextScore}%.`;
    }
  } else if (attempt.correct && attempt.usedHint) {
    action = 'maintain';
    evidence.push(`Correct answer with hint (+5 mastery, smaller gain than independent solve)`);
    evidence.push(`Mastery moved from ${prevScore}% to ${nextScore}%`);
    humanExplanation = `You solved the Level ${prevDiff} ${conceptDef.title} question using a hint. Try one more independently at Level ${newDifficulty} before stepping up difficulty.`;
  } else if (attempt.correct) {
    remedialMode = false;
    action = 'maintain';
    evidence.push(`Independent correct answer (+12 mastery)`);
    evidence.push(`Mastery moved from ${prevScore}% to ${nextScore}% (${nextAttempts} verified attempts)`);
    humanExplanation = `Correct independent solve in ${conceptDef.title}! One more independent correct answer will unlock Level ${Math.min(3, policy.maxDifficulty, prevDiff + 1)}.`;
  } else {
    action = 'maintain';
    evidence.push(`Incorrect response (-10 mastery); single slip does not immediately drop difficulty`);
    if (attempt.misconceptionTag) {
      evidence.push(`Potential misconception: ${attempt.misconceptionTag}`);
    }
    humanExplanation = `Keeping Level ${newDifficulty} in ${conceptDef.title} for another try. Review the step-by-step hint${attempt.misconceptionTag ? ` focusing on: ${attempt.misconceptionTag.toLowerCase()}` : ''}.`;
  }

  // Ensure teacher override recommendation is respected when picking recommendedConceptId
  if (policy.overrideRecommendation) {
    recommendedConceptId = policy.overrideRecommendation;
  }

  const updatedMastery: ConceptMasteryState = {
    conceptId: current.conceptId,
    score: nextScore,
    attempts: nextAttempts,
    correctCount: nextCorrectCount,
    hintAssistedCount: nextHintAssistedCount,
    consecutiveCorrect: action === 'increase_difficulty' ? 0 : nextConsecutiveCorrect,
    consecutiveIncorrect: nextConsecutiveIncorrect,
    currentDifficulty: newDifficulty,
    remedialMode,
    misconceptionCounts: nextMisconceptionCounts,
    lastUpdated: now,
  };

  const decision: AdaptiveDecision = {
    id: `dec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    conceptId: current.conceptId,
    previousDifficulty: prevDiff,
    newDifficulty,
    previousMastery: prevScore,
    newMastery: nextScore,
    action,
    humanExplanation,
    evidence,
    recommendedConceptId,
  };

  const xpAwarded = attempt.correct ? (attempt.usedHint ? 10 : 20) : 5;

  return { updatedMastery, decision, xpAwarded };
}

/**
 * Deterministically evaluates a diagnostic or reassessment submission.
 * Never fabricates gaps without actual assessment evidence.
 */
export function evaluateAssessmentDeterministic(
  type: 'diagnostic' | 'reassessment',
  language: StudentProfile['preferredLanguage'],
  attempts: AttemptRecord[]
): AssessmentSnapshot {
  const totalQuestions = attempts.length;
  const correctCount = attempts.filter((a) => a.correct).length;
  const hintCount = attempts.filter((a) => a.usedHint).length;
  const overallAccuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const conceptAccuracy = {} as AssessmentSnapshot['conceptAccuracy'];
  const misconceptionMap = new Map<string, { conceptId: ConceptId; tag: string; count: number; evidence: string }>();

  for (const cid of Object.keys(CONCEPTS) as ConceptId[]) {
    const conceptAttempts = attempts.filter((a) => a.conceptId === cid);
    const cCorrect = conceptAttempts.filter((a) => a.correct).length;
    conceptAccuracy[cid] = {
      correct: cCorrect,
      total: conceptAttempts.length,
      accuracy: conceptAttempts.length > 0 ? Math.round((cCorrect / conceptAttempts.length) * 100) : -1,
    };

    for (const att of conceptAttempts) {
      if (!att.correct && att.misconceptionTag) {
        const key = `${cid}::${att.misconceptionTag}`;
        const existing = misconceptionMap.get(key);
        const q = VALIDATED_QUESTION_BANK.find((item) => item.id === att.questionId);
        const evidenceStr = `Answered "${att.studentAnswer}" on "${q?.prompt.slice(0, 65) ?? att.questionId}"${
          att.studentExplanation ? ` (Student note: "${att.studentExplanation.slice(0, 80)}")` : ''
        }`;
        if (existing) {
          existing.count += 1;
        } else {
          misconceptionMap.set(key, {
            conceptId: cid,
            tag: att.misconceptionTag,
            count: 1,
            evidence: evidenceStr,
          });
        }
      }
    }
  }

  return {
    id: `${type}-${Date.now()}`,
    type,
    timestamp: new Date().toISOString(),
    language,
    overallAccuracy,
    totalQuestions,
    correctCount,
    hintCount,
    conceptAccuracy,
    identifiedMisconceptions: Array.from(misconceptionMap.values()),
    attempts,
  };
}

/**
 * Selects the next adaptive practice question matching target concept and difficulty,
 * respecting teacher maxDifficulty and avoiding recently answered items when possible.
 */
export function selectNextAdaptiveQuestion(
  conceptId: ConceptId,
  mastery: ConceptMasteryState,
  policy: TeacherPolicy,
  recentQuestionIds: string[]
): MathQuestion {
  const effectiveDifficulty = Math.min(mastery.currentDifficulty, policy.maxDifficulty) as DifficultyLevel;
  const conceptQuestions = VALIDATED_QUESTION_BANK.filter((q) => q.conceptId === conceptId);

  const exactPool = conceptQuestions.filter((q) => q.difficulty === effectiveDifficulty);
  const unseenExact = exactPool.filter((q) => !recentQuestionIds.includes(q.id));
  if (unseenExact.length > 0) return unseenExact[0];
  if (exactPool.length > 0) return exactPool[recentQuestionIds.length % exactPool.length];

  const cappedPool = conceptQuestions.filter((q) => q.difficulty <= policy.maxDifficulty);
  const unseenCapped = cappedPool.filter((q) => !recentQuestionIds.includes(q.id));
  if (unseenCapped.length > 0) return unseenCapped[0];
  if (cappedPool.length > 0) return cappedPool[0];

  return conceptQuestions[0] ?? VALIDATED_QUESTION_BANK[0];
}

/**
 * Selects the student's highest-priority recommended concept based on
 * teacher override -> assigned topics -> lowest mastery concept.
 */
export function getRecommendedConcept(profile: StudentProfile, policy: TeacherPolicy): ConceptId {
  if (policy.overrideRecommendation) {
    return policy.overrideRecommendation;
  }
  const allConcepts = Object.values(profile.mastery);
  // Prioritize assigned concepts that are not yet Proficient
  const assignedWeak = allConcepts
    .filter((m) => policy.assignedConcepts.includes(m.conceptId) && m.score < 70)
    .sort((a, b) => a.score - b.score);
  if (assignedWeak.length > 0) return assignedWeak[0].conceptId;

  const sorted = [...allConcepts].sort((a, b) => a.score - b.score);
  return sorted[0]?.conceptId ?? 'fractions';
}

/**
 * Computes comparable before-and-after learning impact strictly from real assessments.
 * Only reports improvement when BOTH an initial diagnostic and a subsequent reassessment exist.
 */
export function computeLearningImpact(profile: StudentProfile): LearningImpactMetrics {
  const diagnostics = profile.assessments.filter((a) => a.type === 'diagnostic');
  const reassessments = profile.assessments.filter((a) => a.type === 'reassessment');

  const initialDiagnostic = diagnostics[0];
  const latestReassessment = reassessments[reassessments.length - 1];

  if (!initialDiagnostic || !latestReassessment) {
    return {
      comparable: false,
      initialDiagnostic,
      latestReassessment,
      accuracyBefore: initialDiagnostic?.overallAccuracy ?? 0,
      accuracyAfter: latestReassessment?.overallAccuracy ?? 0,
      accuracyDelta: 0,
      masteryDeltaByConcept: [],
      repeatedMistakesBefore: initialDiagnostic?.identifiedMisconceptions.reduce((sum, m) => sum + m.count, 0) ?? 0,
      repeatedMistakesAfter: 0,
      hintRateBefore:
        initialDiagnostic && initialDiagnostic.totalQuestions > 0
          ? Math.round((initialDiagnostic.hintCount / initialDiagnostic.totalQuestions) * 100)
          : 0,
      hintRateAfter: 0,
      completedObjectives: Object.values(profile.mastery)
        .filter((m) => getMasteryTier(m.score, m.attempts) === 'Proficient' || getMasteryTier(m.score, m.attempts) === 'Advanced')
        .map((m) => CONCEPTS[m.conceptId].learningObjective),
    };
  }

  const masteryDeltaByConcept = (Object.keys(CONCEPTS) as ConceptId[])
    .filter(
      (cid) =>
        initialDiagnostic.conceptAccuracy[cid]?.total > 0 && latestReassessment.conceptAccuracy[cid]?.total > 0
    )
    .map((cid) => {
      const before = initialDiagnostic.conceptAccuracy[cid].accuracy;
      const after = latestReassessment.conceptAccuracy[cid].accuracy;
      return {
        conceptId: cid,
        title: CONCEPTS[cid].title,
        before,
        after,
        delta: after - before,
      };
    });

  const repeatedMistakesBefore = initialDiagnostic.identifiedMisconceptions.reduce((s, m) => s + m.count, 0);
  const repeatedMistakesAfter = latestReassessment.identifiedMisconceptions.reduce((s, m) => s + m.count, 0);

  const hintRateBefore =
    initialDiagnostic.totalQuestions > 0
      ? Math.round((initialDiagnostic.hintCount / initialDiagnostic.totalQuestions) * 100)
      : 0;
  const hintRateAfter =
    latestReassessment.totalQuestions > 0
      ? Math.round((latestReassessment.hintCount / latestReassessment.totalQuestions) * 100)
      : 0;

  return {
    comparable: true,
    initialDiagnostic,
    latestReassessment,
    accuracyBefore: initialDiagnostic.overallAccuracy,
    accuracyAfter: latestReassessment.overallAccuracy,
    accuracyDelta: latestReassessment.overallAccuracy - initialDiagnostic.overallAccuracy,
    masteryDeltaByConcept,
    repeatedMistakesBefore,
    repeatedMistakesAfter,
    hintRateBefore,
    hintRateAfter,
    completedObjectives: Object.values(profile.mastery)
      .filter((m) => getMasteryTier(m.score, m.attempts) === 'Proficient' || getMasteryTier(m.score, m.attempts) === 'Advanced')
      .map((m) => CONCEPTS[m.conceptId].learningObjective),
  };
}

/**
 * Validates AI-generated practice questions before showing them to students.
 * Ensures unique MCQ options, valid answer membership, and conservative verification tagging.
 */
export function validateGeneratedQuestion(q: {
  format: MathQuestion['format'];
  prompt: string;
  options?: string[];
  correctAnswer: string;
}): { valid: boolean; verifiedForMastery: boolean; reason?: string } {
  if (!q.prompt.trim() || !q.correctAnswer.trim()) {
    return { valid: false, verifiedForMastery: false, reason: 'Empty prompt or answer' };
  }
  if (q.format === 'mcq') {
    const opts = (q.options ?? []).map((o) => o.trim()).filter(Boolean);
    if (opts.length < 3) {
      return { valid: false, verifiedForMastery: false, reason: 'MCQ needs at least 3 distinct options' };
    }
    const uniqueNormalized = new Set(opts.map((o) => normalizeAnswer(o)));
    if (uniqueNormalized.size !== opts.length) {
      return { valid: false, verifiedForMastery: false, reason: 'Duplicate MCQ options detected' };
    }
    const containsCorrect = opts.some((o) => normalizeAnswer(o) === normalizeAnswer(q.correctAnswer));
    if (!containsCorrect) {
      return { valid: false, verifiedForMastery: false, reason: 'Correct answer missing from MCQ options' };
    }
  }
  if (q.format === 'true_false') {
    const ans = normalizeAnswer(q.correctAnswer);
    if (ans !== 'true' && ans !== 'false') {
      return { valid: false, verifiedForMastery: false, reason: 'True/False answer must be True or False' };
    }
  }
  // Per spec: AI-generated questions are NEVER counted toward formal mastery unless deterministically verified
  return { valid: true, verifiedForMastery: false };
}

/**
 * Builds a compact, privacy-preserving learning memory summary (no PII) for Gemini requests.
 */
export function buildCompactLearningMemory(profile: StudentProfile, policy: TeacherPolicy): string {
  const masterySummary = (Object.values(profile.mastery) as ConceptMasteryState[])
    .map((m) => `${CONCEPTS[m.conceptId].title}: ${m.score}% (${getMasteryTier(m.score, m.attempts)}, L${m.currentDifficulty}, ${m.attempts} attempts)`)
    .join('; ');

  const misconceptions = (Object.values(profile.mastery) as ConceptMasteryState[])
    .flatMap((m) =>
      Object.entries(m.misconceptionCounts).map(([tag, count]) => `${CONCEPTS[m.conceptId].title}: ${tag} (${count}x)`)
    )
    .slice(0, 6);

  const recentDecisions = profile.adaptiveDecisions
    .slice(-3)
    .map((d) => d.humanExplanation)
    .join(' | ');

  return [
    `Grade: Class ${profile.grade}`,
    `Preferred Language: ${profile.preferredLanguage}`,
    `Subject: ${profile.subject}`,
    `Mastery: ${masterySummary}`,
    `Identified Misconceptions: ${misconceptions.length > 0 ? misconceptions.join('; ') : 'None recorded yet'}`,
    `Recent Adaptive Decisions: ${recentDecisions || 'None yet'}`,
    `Teacher Guardrails: maxDifficulty=L${policy.maxDifficulty}, socraticOnly=${policy.socraticOnly}, allowedSubjects=${policy.allowedSubjects.join(',')}`,
  ].join('\n');
}
