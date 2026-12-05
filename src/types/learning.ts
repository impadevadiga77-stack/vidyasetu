export type LanguageCode = 'en' | 'kn' | 'hi' | 'mr' | 'ta' | 'te' | 'ml';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  tier: 'verified' | 'beta';
  speechLocale: string;
  sampleGreeting: string;
  sampleQuestion: string;
}

export type MasteryTier = 'Foundation' | 'Developing' | 'Proficient' | 'Advanced';

export type ConceptId =
  | 'fractions'
  | 'decimals_percentages'
  | 'integers'
  | 'linear_equations'
  | 'ratios_proportions'
  | 'geometry_angles';

export type QuestionFormat = 'mcq' | 'numerical' | 'true_false' | 'fill_blank' | 'short_concept';

export type DifficultyLevel = 1 | 2 | 3;

export interface ConceptDefinition {
  id: ConceptId;
  title: string;
  nativeTitles: Partial<Record<LanguageCode, string>>;
  gradeRange: [number, number];
  prerequisiteId?: ConceptId;
  description: string;
  learningObjective: string;
}

export interface MathQuestion {
  id: string;
  conceptId: ConceptId;
  grade: 6 | 7 | 8;
  difficulty: DifficultyLevel;
  format: QuestionFormat;
  prompt: string;
  localizedPrompts?: Partial<Record<LanguageCode, string>>;
  latex?: string;
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  hint: string;
  localizedHints?: Partial<Record<LanguageCode, string>>;
  explanation: string;
  misconceptionByOption?: Record<string, string>;
  defaultMisconception: string;
  verified: boolean;
  source: 'validated-bank' | 'ai-generated';
}

export interface AttemptRecord {
  id: string;
  questionId: string;
  conceptId: ConceptId;
  difficulty: DifficultyLevel;
  studentAnswer: string;
  studentExplanation?: string;
  correct: boolean;
  usedHint: boolean;
  responseTimeMs: number;
  misconceptionTag?: string;
  verifiedForMastery: boolean;
  timestamp: string;
}

export interface ConceptMasteryState {
  conceptId: ConceptId;
  score: number; // 0..100
  attempts: number;
  correctCount: number;
  hintAssistedCount: number;
  consecutiveCorrect: number;
  consecutiveIncorrect: number;
  currentDifficulty: DifficultyLevel;
  remedialMode: boolean;
  misconceptionCounts: Record<string, number>;
  lastUpdated: string;
}

export interface AdaptiveDecision {
  id: string;
  timestamp: string;
  conceptId: ConceptId;
  previousDifficulty: DifficultyLevel;
  newDifficulty: DifficultyLevel;
  previousMastery: number;
  newMastery: number;
  action: 'increase_difficulty' | 'maintain' | 'remedial_teaching' | 'prerequisite_practice' | 'capped_by_teacher';
  humanExplanation: string;
  evidence: string[];
  recommendedConceptId: ConceptId;
}

export interface AssessmentSnapshot {
  id: string;
  type: 'diagnostic' | 'reassessment';
  timestamp: string;
  language: LanguageCode;
  overallAccuracy: number;
  totalQuestions: number;
  correctCount: number;
  hintCount: number;
  conceptAccuracy: Record<ConceptId, { correct: number; total: number; accuracy: number }>;
  identifiedMisconceptions: Array<{ conceptId: ConceptId; tag: string; count: number; evidence: string }>;
  attempts: AttemptRecord[];
  aiReport?: DiagnosticReport;
}

export interface DiagnosticReport {
  source: 'live-ai' | 'curated-fallback';
  modelUsed: string;
  summary: string;
  strongConcepts: string[];
  weakConcepts: string[];
  suspectedMisconceptions: Array<{
    concept: string;
    misconception: string;
    evidence: string;
  }>;
  recommendedSequence: Array<{
    step: number;
    conceptId: ConceptId;
    title: string;
    reason: string;
    suggestedDifficulty: DifficultyLevel;
  }>;
  suggestedDifficulty: DifficultyLevel;
  personalizedGoals: string[];
  disclaimer: string;
}

export type TutorActionType =
  | 'chat'
  | 'explain_again'
  | 'make_simpler'
  | 'give_example'
  | 'give_hint'
  | 'test_understanding';

export interface TutorStructuredReply {
  explanation: string;
  mathLatex?: string;
  language: LanguageCode;
  concept: string;
  misconception: string;
  hint: string;
  difficulty: DifficultyLevel;
  nextAction: string;
  recommendationReason: string;
  socraticQuestion?: string;
  everydayExample?: string;
  safetyStatus: 'safe' | 'redirected_educational' | 'blocked_by_teacher_policy';
  source: 'live-ai' | 'curated-fallback';
  modelUsed: string;
  latencyMs: number;
  validationPassed: boolean;
}

export interface TutorMessage {
  id: string;
  role: 'student' | 'tutor';
  content: string;
  timestamp: string;
  language: LanguageCode;
  actionType?: TutorActionType;
  structured?: TutorStructuredReply;
}

export interface TeacherPolicy {
  profileId: string;
  aiTutorEnabled: boolean;
  socraticOnly: boolean;
  maxDifficulty: DifficultyLevel;
  allowedSubjects: string[];
  assignedConcepts: ConceptId[];
  overrideRecommendation: ConceptId | '';
  teacherNote: string;
  updatedAt: string;
}

export interface LearningImpactMetrics {
  comparable: boolean;
  initialDiagnostic?: AssessmentSnapshot;
  latestReassessment?: AssessmentSnapshot;
  accuracyBefore: number;
  accuracyAfter: number;
  accuracyDelta: number;
  masteryDeltaByConcept: Array<{
    conceptId: ConceptId;
    title: string;
    before: number;
    after: number;
    delta: number;
  }>;
  repeatedMistakesBefore: number;
  repeatedMistakesAfter: number;
  hintRateBefore: number;
  hintRateAfter: number;
  completedObjectives: string[];
}

export interface StudentProfile {
  id: string;
  nickname: string;
  grade: 6 | 7 | 8;
  preferredLanguage: LanguageCode;
  subject: string;
  learningGoal: string;
  avatarKey: 'aryan' | 'ananya' | 'custom';
  isDemoSeed?: boolean;
  xp: number;
  streakDays: number;
  dailyGoalTarget: number;
  dailyGoalProgress: number;
  achievements: string[];
  mastery: Record<ConceptId, ConceptMasteryState>;
  adaptiveDecisions: AdaptiveDecision[];
  assessments: AssessmentSnapshot[];
  practiceHistory: AttemptRecord[];
  tutorMessages: TutorMessage[];
  completedLessons: ConceptId[];
  createdAt: string;
  updatedAt: string;
}

export interface AiDiagnosticStatus {
  connected: boolean;
  configured: boolean;
  primaryModel: string;
  fallbackModel: string;
  activeModel: string;
  liveTranslateModel: string;
  proModelAvailable: boolean;
  lastSuccessAt: string | null;
  lastLatencyMs: number | null;
  lastError: string | null;
  fallbackActive: boolean;
  lastValidationStatus: 'passed' | 'repaired' | 'failed' | 'untested';
  totalRequests: number;
  cacheHits: number;
}

export interface TeacherClassInsight {
  source: 'live-ai' | 'curated-fallback';
  modelUsed: string;
  overview: string;
  priorityInterventions: Array<{
    studentNickname: string;
    concept: string;
    reason: string;
    suggestedAction: string;
  }>;
  commonClassMisconceptions: string[];
  recommendedGroupActivity: string;
}
