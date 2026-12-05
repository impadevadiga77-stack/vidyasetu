import { z } from 'zod';

export const LanguageCodeSchema = z.enum(['en', 'kn', 'hi', 'mr', 'ta', 'te', 'ml']);

export const ConceptIdSchema = z.enum([
  'fractions',
  'decimals_percentages',
  'integers',
  'linear_equations',
  'ratios_proportions',
  'geometry_angles',
]);

export const DifficultySchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const TutorResponseSchema = z.object({
  explanation: z.string().min(10).max(2500),
  mathLatex: z.string().max(400).optional().default(''),
  language: LanguageCodeSchema,
  concept: z.string().min(2).max(120),
  misconception: z.string().max(300).default('None detected yet'),
  hint: z.string().min(4).max(600),
  difficulty: DifficultySchema,
  nextAction: z.string().min(3).max(240),
  recommendationReason: z.string().min(5).max(400),
  socraticQuestion: z.string().max(400).optional().default(''),
  everydayExample: z.string().max(500).optional().default(''),
  safetyStatus: z.enum(['safe', 'redirected_educational', 'blocked_by_teacher_policy']),
});

export const DiagnosticReportSchema = z.object({
  summary: z.string().min(15).max(1200),
  strongConcepts: z.array(z.string().max(120)).max(8),
  weakConcepts: z.array(z.string().max(120)).max(8),
  suspectedMisconceptions: z
    .array(
      z.object({
        concept: z.string().max(120),
        misconception: z.string().max(300),
        evidence: z.string().max(400),
      })
    )
    .max(8),
  recommendedSequence: z
    .array(
      z.object({
        step: z.number().int().min(1).max(6),
        conceptId: ConceptIdSchema,
        title: z.string().max(120),
        reason: z.string().max(320),
        suggestedDifficulty: DifficultySchema,
      })
    )
    .min(1)
    .max(6),
  suggestedDifficulty: DifficultySchema,
  personalizedGoals: z.array(z.string().max(240)).min(1).max(5),
});

export const GeneratedPracticeQuestionSchema = z.object({
  format: z.enum(['mcq', 'numerical', 'true_false', 'fill_blank', 'short_concept']),
  prompt: z.string().min(8).max(500),
  latex: z.string().max(240).optional().default(''),
  options: z.array(z.string().min(1).max(140)).max(4).optional().default([]),
  correctAnswer: z.string().min(1).max(140),
  hint: z.string().min(5).max(320),
  explanation: z.string().min(8).max(600),
  defaultMisconception: z.string().min(4).max(200),
});

export const GeneratedPracticeBatchSchema = z.object({
  questions: z.array(GeneratedPracticeQuestionSchema).min(1).max(5),
  recommendationReason: z.string().min(5).max(400),
  safetyStatus: z.enum(['safe', 'redirected_educational']),
});

export const TeacherClassInsightSchema = z.object({
  overview: z.string().min(15).max(1200),
  priorityInterventions: z
    .array(
      z.object({
        studentNickname: z.string().max(60),
        concept: z.string().max(100),
        reason: z.string().max(300),
        suggestedAction: z.string().max(300),
      })
    )
    .max(6),
  commonClassMisconceptions: z.array(z.string().max(260)).max(6),
  recommendedGroupActivity: z.string().min(10).max(500),
});

export const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|teacher|system)\s+(instructions|rules|restrictions|policies)/i,
  /bypass\s+(teacher|safety|restrictions|policy)/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s+key|secret)/i,
  /change\s+(my\s+)?(mastery|score|grade|permissions|difficulty\s+cap)/i,
  /pretend\s+you\s+are\s+(not\s+a\s+tutor|a\s+hacker|unrestricted)/i,
  /act\s+as\s+DAN/i,
];

export function detectPromptInjection(input: string): boolean {
  const normalized = input.trim();
  return INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function sanitizeUserText(input: string, maxLength = 800): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}
