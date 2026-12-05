import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAdaptiveAttempt,
  checkQuestionAnswer,
  computeLearningImpact,
  evaluateAssessmentDeterministic,
  getMasteryTier,
  selectNextAdaptiveQuestion,
  validateGeneratedQuestion,
} from './adaptiveEngine';
import { createDefaultTeacherPolicy, createInitialMasteryMap, createSeededDemoProfiles, VALIDATED_QUESTION_BANK } from '../data/curriculum';
import type { AttemptRecord } from '../types/learning';

test('getMasteryTier requires >= 3 verified attempts before declaring Proficient or Advanced', () => {
  assert.equal(getMasteryTier(35, 3), 'Foundation');
  assert.equal(getMasteryTier(55, 3), 'Developing');
  assert.equal(getMasteryTier(78, 3), 'Proficient');
  assert.equal(getMasteryTier(94, 3), 'Advanced');
  // High score with only 1-2 attempts must stay Developing
  assert.equal(getMasteryTier(85, 2), 'Developing');
  assert.equal(getMasteryTier(95, 1), 'Developing');
});

test('independent correct increases mastery more than hint-assisted correct, and slow response time is never penalized', () => {
  const mastery = createInitialMasteryMap().fractions;
  const policy = createDefaultTeacherPolicy('p1');

  const slowIndependent: AttemptRecord = {
    id: 'a1',
    questionId: 'frac-d1-1',
    conceptId: 'fractions',
    difficulty: 1,
    studentAnswer: '3/4',
    correct: true,
    usedHint: false,
    responseTimeMs: 185000, // over 3 minutes — must NOT be penalized
    verifiedForMastery: true,
    timestamp: new Date().toISOString(),
  };

  const res1 = applyAdaptiveAttempt(mastery, slowIndependent, policy);
  assert.equal(res1.updatedMastery.score, mastery.score + 12);

  const hintCorrect: AttemptRecord = {
    ...slowIndependent,
    id: 'a2',
    usedHint: true,
    responseTimeMs: 4000,
  };
  const res2 = applyAdaptiveAttempt(mastery, hintCorrect, policy);
  assert.equal(res2.updatedMastery.score, mastery.score + 5);
  assert.ok(res1.updatedMastery.score > res2.updatedMastery.score);
});

test('two consecutive independent correct answers increase difficulty unless capped by teacher policy', () => {
  const mastery = createInitialMasteryMap().fractions;
  const openPolicy = createDefaultTeacherPolicy('p1');
  const cappedPolicy = { ...openPolicy, maxDifficulty: 1 as const };

  const attempt = (id: string): AttemptRecord => ({
    id,
    questionId: 'frac-d1-1',
    conceptId: 'fractions',
    difficulty: 1,
    studentAnswer: '3/4',
    correct: true,
    usedHint: false,
    responseTimeMs: 12000,
    verifiedForMastery: true,
    timestamp: new Date().toISOString(),
  });

  // Open policy: 2 consecutive correct -> steps up from L1 to L2
  const step1 = applyAdaptiveAttempt(mastery, attempt('1'), openPolicy);
  assert.equal(step1.updatedMastery.currentDifficulty, 1);
  const step2 = applyAdaptiveAttempt(step1.updatedMastery, attempt('2'), openPolicy);
  assert.equal(step2.updatedMastery.currentDifficulty, 2);
  assert.equal(step2.decision.action, 'increase_difficulty');
  assert.match(step2.decision.humanExplanation, /Level 1 to Level 2/);

  // Teacher maxDifficulty = 1 cap must prevent stepping up
  const c1 = applyAdaptiveAttempt(mastery, attempt('c1'), cappedPolicy);
  const c2 = applyAdaptiveAttempt(c1.updatedMastery, attempt('c2'), cappedPolicy);
  assert.equal(c2.updatedMastery.currentDifficulty, 1);
  assert.equal(c2.decision.action, 'capped_by_teacher');
});

test('two consecutive incorrect answers with repeated misconception trigger remedial/prerequisite practice', () => {
  const mastery = { ...createInitialMasteryMap().fractions, currentDifficulty: 2 as const, score: 50 };
  const policy = createDefaultTeacherPolicy('p1');

  const wrong = (id: string): AttemptRecord => ({
    id,
    questionId: 'frac-d2-1',
    conceptId: 'fractions',
    difficulty: 2,
    studentAnswer: '2/6',
    correct: false,
    usedHint: false,
    responseTimeMs: 15000,
    misconceptionTag: 'Adding both numerators and denominators directly without finding a common denominator',
    verifiedForMastery: true,
    timestamp: new Date().toISOString(),
  });

  const w1 = applyAdaptiveAttempt(mastery, wrong('w1'), policy);
  assert.equal(w1.updatedMastery.score, 40);
  const w2 = applyAdaptiveAttempt(w1.updatedMastery, wrong('w2'), policy);
  assert.equal(w2.updatedMastery.score, 30);
  assert.equal(w2.updatedMastery.currentDifficulty, 1);
  assert.equal(w2.updatedMastery.remedialMode, true);
  assert.equal(w2.decision.action, 'prerequisite_practice');
  assert.equal(w2.decision.recommendedConceptId, 'integers');
});

test('unverified AI-generated questions never modify formal mastery score', () => {
  const mastery = createInitialMasteryMap().fractions;
  const policy = createDefaultTeacherPolicy('p1');

  const unverifiedAttempt: AttemptRecord = {
    id: 'ai1',
    questionId: 'ai-q-1',
    conceptId: 'fractions',
    difficulty: 2,
    studentAnswer: '3/4',
    correct: true,
    usedHint: false,
    responseTimeMs: 8000,
    verifiedForMastery: false,
    timestamp: new Date().toISOString(),
  };

  const res = applyAdaptiveAttempt(mastery, unverifiedAttempt, policy);
  assert.equal(res.updatedMastery.score, mastery.score);
  assert.equal(res.updatedMastery.attempts, mastery.attempts);
});

test('validateGeneratedQuestion rejects duplicate options and flags AI questions as unverified for formal mastery', () => {
  const dup = validateGeneratedQuestion({
    format: 'mcq',
    prompt: 'What is 1/2 + 1/4?',
    options: ['3/4', '3/4', '2/6', '1/2'],
    correctAnswer: '3/4',
  });
  assert.equal(dup.valid, false);

  const ok = validateGeneratedQuestion({
    format: 'mcq',
    prompt: 'What is 1/2 + 1/4?',
    options: ['3/4', '2/6', '1/2', '1/4'],
    correctAnswer: '3/4',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.verifiedForMastery, false);
});

test('checkQuestionAnswer verifies fractions and numerical equivalence accurately', () => {
  const q = VALIDATED_QUESTION_BANK.find((item) => item.id === 'frac-d2-1')!;
  assert.equal(checkQuestionAnswer(q, '3/4'), true);
  assert.equal(checkQuestionAnswer(q, '0.75'), true);
  assert.equal(checkQuestionAnswer(q, '2/6'), false);
});

test('computeLearningImpact reports comparable improvement only when both diagnostic and reassessment exist', () => {
  const { profiles } = createSeededDemoProfiles();
  const student = profiles[0];

  // No assessments yet -> not comparable
  assert.equal(computeLearningImpact(student).comparable, false);

  const diag = evaluateAssessmentDeterministic('diagnostic', 'kn', [
    {
      id: 'd1',
      questionId: 'frac-d2-1',
      conceptId: 'fractions',
      difficulty: 2,
      studentAnswer: '2/6',
      correct: false,
      usedHint: true,
      responseTimeMs: 10000,
      misconceptionTag: 'Adding denominators',
      verifiedForMastery: true,
      timestamp: new Date().toISOString(),
    },
    {
      id: 'd2',
      questionId: 'int-d1-1',
      conceptId: 'integers',
      difficulty: 1,
      studentAnswer: '4°C',
      correct: true,
      usedHint: false,
      responseTimeMs: 9000,
      verifiedForMastery: true,
      timestamp: new Date().toISOString(),
    },
  ]);

  student.assessments = [diag];
  assert.equal(computeLearningImpact(student).comparable, false);

  const reass = evaluateAssessmentDeterministic('reassessment', 'kn', [
    {
      id: 'r1',
      questionId: 'frac-d2-3',
      conceptId: 'fractions',
      difficulty: 2,
      studentAnswer: '1/2',
      correct: true,
      usedHint: false,
      responseTimeMs: 9000,
      verifiedForMastery: true,
      timestamp: new Date().toISOString(),
    },
    {
      id: 'r2',
      questionId: 'int-d2-1',
      conceptId: 'integers',
      difficulty: 2,
      studentAnswer: '9',
      correct: true,
      usedHint: false,
      responseTimeMs: 8000,
      verifiedForMastery: true,
      timestamp: new Date().toISOString(),
    },
  ]);

  student.assessments = [diag, reass];
  const impact = computeLearningImpact(student);
  assert.equal(impact.comparable, true);
  assert.equal(impact.accuracyBefore, 50);
  assert.equal(impact.accuracyAfter, 100);
  assert.equal(impact.accuracyDelta, 50);
  assert.equal(impact.repeatedMistakesBefore, 1);
  assert.equal(impact.repeatedMistakesAfter, 0);
});

test('selectNextAdaptiveQuestion respects teacher maxDifficulty cap', () => {
  const mastery = { ...createInitialMasteryMap().fractions, currentDifficulty: 3 as const };
  const policy = { ...createDefaultTeacherPolicy('p1'), maxDifficulty: 1 as const };
  const nextQ = selectNextAdaptiveQuestion('fractions', mastery, policy, []);
  assert.equal(nextQ.difficulty, 1);
});
