import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Globe,
  GraduationCap,
  Layers,
  Mic,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/curriculum';
import type { LanguageCode } from '../types/learning';
import { MathFormula } from './MathText';
import { ProgressRing } from './ProgressRing';

interface LandingPageProps {
  onStartLearning: () => void;
  onOpenTeacherPortal: () => void;
  onQuickStartDemo: (lang: LanguageCode) => void;
}

const PREVIEW_SAMPLES: Record<
  'en' | 'kn' | 'hi',
  {
    prompt: string;
    socraticReply: string;
    example: string;
    whyReason: string;
    languageLabel: string;
  }
> = {
  kn: {
    languageLabel: 'Kannada (ಕನ್ನಡ)',
    prompt: 'Fractions andre enu? 1/2 + 1/4 ಹೇಗೆ ಕೂಡಿಸುವುದು?',
    socraticReply:
      'ಒಳ್ಳೆಯ ಪ್ರಶ್ನೆ! 1/2 ಮತ್ತು 1/4 ಕೂಡಿಸುವ ಮೊದಲು, ಅವುಗಳ ಛೇದ (denominator) ಒಂದೇ ಇದೆಯೇ ಎಂದು ನೋಡಿ. ಅರ್ಧ ದೋಸೆಯಲ್ಲಿ ಎಷ್ಟು ಕಾಲು (1/4) ಭಾಗಗಳಿರುತ್ತವೆ?',
    example: 'ಒಂದು ಮಸಾಲೆ ದೋಸೆಯನ್ನು 4 ಸಮಾನ ಭಾಗ ಮಾಡಿ: 1/2 = 2/4. ಆದ್ದರಿಂದ 2/4 + 1/4 = 3/4.',
    whyReason:
      'Two recent fraction answers combined denominators directly (2/6). Difficulty is set to Level 1 with visual Kannada scaffolding.',
  },
  hi: {
    languageLabel: 'Hindi (हिन्दी)',
    prompt: 'Fractions mein 1/2 + 1/4 kaise jodte hain?',
    socraticReply:
      'बहुत अच्छा सवाल! 1/2 और 1/4 को जोड़ने से पहले हमें क्या बराबर बनाना होगा? आधी रोटी में एक-चौथाई (1/4) के कितने टुकड़े होते हैं?',
    example: 'एक रोटी के 4 बराबर भाग करें: 1/2 = 2/4, इसलिए 2/4 + 1/4 = 3/4 बनता है।',
    whyReason:
      'Recent diagnostic evidence showed unlike-denominator confusion. Socratic hints guide equivalent fractions first.',
  },
  en: {
    languageLabel: 'English',
    prompt: 'What is 1/2 + 1/4?',
    socraticReply:
      'Great question! Before adding 1/2 and 1/4, what do we need to make equal so both slices are the same size? How many quarters fit inside one half?',
    example: 'Cut a chapati into 4 quarters: 1/2 is 2 quarters (2/4). Adding 1 more quarter makes 3/4.',
    whyReason:
      'Mastery in Fractions is 32% (Foundation). Two consecutive correct solves without hints will automatically unlock Level 2.',
  },
};

export function LandingPage({
  onStartLearning,
  onOpenTeacherPortal,
  onQuickStartDemo,
}: LandingPageProps) {
  const [previewLang, setPreviewLang] = useState<'kn' | 'hi' | 'en'>('kn');
  const [previewStep, setPreviewStep] = useState<'struggling' | 'improving'>('struggling');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [fractionImgFailed, setFractionImgFailed] = useState(false);

  const sample = PREVIEW_SAMPLES[previewLang];
  const verifiedLangs = SUPPORTED_LANGUAGES.filter((l) => l.tier === 'verified');
  const betaLangs = SUPPORTED_LANGUAGES.filter((l) => l.tier === 'beta');

  return (
    <div className="min-h-screen bg-[#FAF7F2] dark:bg-[#0D1017] text-stone-900 dark:text-stone-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 dark:bg-[#0D1017]/95 backdrop-blur-sm border-b border-stone-200/80 dark:border-stone-800">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-indigo-950 dark:text-stone-100 whitespace-nowrap shrink-0"
          >
            VidyaSetu AI
          </a>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600 dark:text-stone-300"
          >
            <a
              href="#adaptive-preview"
              className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
            >
              Adaptive Engine
            </a>
            <a
              href="#languages"
              className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <a
              href="#features"
              className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#ai-safety"
              className="hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
            >
              AI Safety
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onStartLearning}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
            >
              Start Learning
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="max-w-6xl mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                Class 6–8 Mathematics · Kannada, Hindi &amp; English · Teacher-Controlled AI
              </p>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-stone-950 dark:text-white">
                Every Student. Every Language. Their Own Pace.
              </h1>

              <p className="text-base sm:text-lg leading-relaxed text-stone-600 dark:text-stone-300 max-w-xl">
                VidyaSetu AI diagnoses exact mathematical misconceptions, teaches through Socratic
                guidance in a student’s own language, translates speech live, and adapts practice
                difficulty transparently while keeping teachers in firm control.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={onStartLearning}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800 transition-colors whitespace-nowrap"
                >
                  Start Learning
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenTeacherPortal}
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-6 py-3 text-sm font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                >
                  <GraduationCap className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Teacher Portal
                </button>
              </div>

              <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-stone-500 dark:text-stone-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" aria-hidden="true" />
                  Deterministic scoring &amp; mastery engine
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                  Live Gemini tutoring &amp; speech translation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-purple-500" aria-hidden="true" />
                  Shared-device &amp; Firebase cloud sync
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 flex flex-col">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_vidyasetu_classroom_1796413701777.jpg"
                    alt="Indian middle-school students solving fraction mathematics collaboratively in a sunlit classroom"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-72 sm:h-80 lg:h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-72 sm:h-80 lg:h-full bg-gradient-to-br from-indigo-50 to-emerald-50 dark:from-indigo-950/50 dark:to-emerald-950/30 flex flex-col items-center justify-center p-8 text-center">
                    <BookOpen className="h-10 w-10 text-indigo-600 dark:text-indigo-400 mb-3" />
                    <p className="font-display text-lg font-semibold">Multilingual Adaptive Classroom</p>
                  </div>
                )}
                <div className="p-4 sm:p-5 bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Guided Demo Journey Ready
                    </p>
                    <p className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                      Aryan · Class 7 · Kannada Fractions Track
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickStartDemo('kn')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
                  >
                    Launch Kannada Demo
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Dashboard & Multilingual Adaptive Showcase */}
        <section
          id="adaptive-preview"
          className="border-t border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-950/40 py-16 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-6 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  Interactive Preview
                </p>
                <h2 className="font-display text-3xl font-bold text-stone-900 dark:text-white">
                  See how VidyaSetu adapts language and difficulty in real time
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-300">
                  Switch languages without losing tutoring context, and compare how the deterministic
                  mastery engine responds to repeated mistakes versus independent mastery.
                </p>
              </div>

              {/* Interactive Language Segmented Control */}
              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 self-start"
                role="tablist"
                aria-label="Preview language switcher"
              >
                {(['kn', 'hi', 'en'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    role="tab"
                    aria-selected={previewLang === code}
                    onClick={() => setPreviewLang(code)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      previewLang === code
                        ? 'bg-white dark:bg-stone-800 text-indigo-700 dark:text-indigo-300 shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                    }`}
                  >
                    {code === 'kn' ? 'ಕನ್ನಡ (Kannada)' : code === 'hi' ? 'हिन्दी (Hindi)' : 'English'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Live Socratic Tutor Preview */}
              <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FAF7F2] dark:bg-stone-900 p-6 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                    <span>Socratic Tutor · {sample.languageLabel}</span>
                    <span>Topic: Fractions · Level {previewStep === 'struggling' ? 1 : 2}</span>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 p-4">
                    <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                      Student asks (mixed-language supported)
                    </p>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                      “{sample.prompt}”
                    </p>
                  </div>

                  <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/60 p-4 space-y-3">
                    <p className="text-xs font-semibold text-indigo-800 dark:text-indigo-300">
                      VidyaSetu AI Socratic Response
                    </p>
                    <p className="text-sm leading-relaxed text-stone-800 dark:text-stone-200">
                      {sample.socraticReply}
                    </p>
                    <div className="py-2 px-3 rounded-lg bg-white dark:bg-stone-900 border border-indigo-100 dark:border-indigo-900/50 text-center">
                      <MathFormula latex="\frac{1}{2} + \frac{1}{4} = \frac{2}{4} + \frac{1}{4} = \frac{3}{4}" />
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300">
                      <strong className="font-semibold text-stone-800 dark:text-stone-100">
                        Everyday Example:{' '}
                      </strong>
                      {sample.example}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-stone-500 dark:text-stone-400">
                    Try this live with Gemini in the student workspace
                  </span>
                  <button
                    type="button"
                    onClick={() => onQuickStartDemo(previewLang)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                  >
                    Open Live Tutor in {sample.languageLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Right: Adaptive Engine State & Explainable Reason */}
              <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FAF7F2] dark:bg-stone-900 p-6 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-white">
                      Adaptive Mastery Demo
                    </h3>
                    <div className="inline-flex p-0.5 rounded-lg bg-stone-200/70 dark:bg-stone-800">
                      <button
                        type="button"
                        onClick={() => setPreviewStep('struggling')}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                          previewStep === 'struggling'
                            ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs'
                            : 'text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        2 Missed
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewStep('improving')}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                          previewStep === 'improving'
                            ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs'
                            : 'text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        2 Correct
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 py-2">
                    <ProgressRing
                      value={previewStep === 'struggling' ? 32 : 74}
                      size={88}
                      strokeWidth={8}
                      tone={previewStep === 'struggling' ? 'amber' : 'emerald'}
                    />
                    <div className="space-y-1">
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Fractions Mastery Tier
                      </p>
                      <p className="text-base font-semibold text-stone-900 dark:text-white">
                        {previewStep === 'struggling'
                          ? 'Foundation · Level 1 Remedial'
                          : 'Proficient · Level 2 Unlocked'}
                      </p>
                      <p className="text-xs text-stone-600 dark:text-stone-300">
                        {previewStep === 'struggling'
                          ? 'Triggered by 2 denominator errors'
                          : '2 independent solves without hints'}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 p-4 space-y-1.5">
                    <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                      Why am I learning this?
                    </p>
                    <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                      {previewStep === 'struggling'
                        ? sample.whyReason
                        : 'Difficulty automatically stepped up from Level 1 to Level 2 because you solved two consecutive equivalent-fraction questions independently without hints.'}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 h-32">
                  {!fractionImgFailed ? (
                    <img
                      src="/src/assets/images/concept_fractions_visual_1796413701738.jpg"
                      alt="Visual fraction models made of ceramic wedges and mango slices"
                      referrerPolicy="no-referrer"
                      onError={() => setFractionImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center text-xs text-indigo-700 dark:text-indigo-300">
                      Visual Fraction Models
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento Grid */}
        <section id="features" className="max-w-6xl mx-auto px-6 py-16 lg:py-20 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              Built for Learning Impact
            </p>
            <h2 className="font-display text-3xl font-bold text-stone-900 dark:text-white">
              Genuine intelligence paired with deterministic educational rigor
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={<Brain className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
              title="Diagnostic Gap Analysis"
              description="Objective scores are calculated deterministically while Gemini synthesizes misconception patterns and evidence-backed learning roadmaps."
            />
            <FeatureCard
              icon={<Layers className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
              title="True Adaptive Difficulty"
              description="Every concept tracks mastery (0–100), hint dependency, and streaks. Difficulty shifts dynamically with human-readable explanations."
            />
            <FeatureCard
              icon={<Globe className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
              title="Multilingual Socratic Tutor"
              description="Understands mixed-language questions like 'Fractions andre enu?', explains with KaTeX notation and Indian everyday examples."
            />
            <FeatureCard
              icon={<Mic className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
              title="Real-Time Speech Translation"
              description="Stream spoken math questions in real time with Gemini Live Translate for instant bilingual classroom audio and live transcripts."
            />
            <FeatureCard
              icon={<Sliders className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />}
              title="Teacher Guardrails Enforced"
              description="Teachers cap difficulty, require Socratic-only mode, pause the AI tutor, restrict subjects, and override topic sequences—enforced in code."
            />
            <FeatureCard
              icon={<CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
              title="Shared-Device & Cloud Profiles"
              description="Multiple students share one tablet or laptop with isolated language, memory, XP, and history—plus Google Sign-In for Firestore cloud sync."
            />
          </div>
        </section>

        {/* Supported Languages Section (Honest Verification Tiers) */}
        <section
          id="languages"
          className="border-t border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-950/40 py-16"
        >
          <div className="max-w-6xl mx-auto px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                Multilingual Support
              </p>
              <h2 className="font-display text-3xl font-bold text-stone-900 dark:text-white">
                Complete, tested tutoring in three core languages—and expanding carefully
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300">
                Students can switch languages mid-conversation without losing their mastery records
                or AI tutoring context.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {verifiedLangs.map((lang) => (
                <div
                  key={lang.code}
                  className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FAF7F2] dark:bg-stone-900 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-xl font-bold text-stone-900 dark:text-white">
                        {lang.nativeName}
                      </h3>
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Verified Support
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      {lang.name} · Localized question bank, tutor &amp; live translation
                    </p>
                    <p className="text-sm text-stone-700 dark:text-stone-300 pt-2">
                      {lang.sampleGreeting}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickStartDemo(lang.code)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline self-start"
                  >
                    Start in {lang.name}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FAF7F2]/70 dark:bg-stone-900/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-stone-900 dark:text-white">
                  Preview Languages (Tutor &amp; Live Translation Beta)
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Available via Gemini multilingual tutoring and live speech translation while
                  localized question banks are expanded:
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-stone-700 dark:text-stone-300">
                {betaLangs.map((l, i) => (
                  <span key={l.code}>
                    {l.nativeName} ({l.name})
                    {i < betaLangs.length - 1 ? ' ·' : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* AI Safety & Transparency */}
        <section id="ai-safety" className="max-w-6xl mx-auto px-6 py-16">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2 text-indigo-700 dark:text-indigo-300 text-sm font-semibold">
                <ShieldCheck className="h-5 w-5" />
                <span>Safety, Privacy &amp; Honest AI</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-stone-900 dark:text-white">
                Designed to keep students safe and teachers in authority
              </h2>
              <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                AI responses can occasionally make mistakes. VidyaSetu AI separates verified math
                scoring from generative explanations and enforces classroom rules in application
                code—never relying on prompts alone.
              </p>
            </div>

            <ul className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-stone-700 dark:text-stone-300">
              <li className="space-y-1">
                <p className="font-semibold text-stone-900 dark:text-white">
                  Server-side API &amp; Policy Enforcement
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Gemini keys never reach the browser. Disabled tutor, restricted subjects, and
                  prompt-injection attempts are blocked on the server.
                </p>
              </li>
              <li className="space-y-1">
                <p className="font-semibold text-stone-900 dark:text-white">
                  Validated Formal Mastery
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Formal mastery scores only change from verified bank questions—never from
                  unverified AI-generated practice or slow response timers.
                </p>
              </li>
              <li className="space-y-1">
                <p className="font-semibold text-stone-900 dark:text-white">
                  Minimal Personal Data
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Students use nicknames on shared devices. Only compact learning-gap summaries—no
                  PII—are sent to Gemini.
                </p>
              </li>
              <li className="space-y-1">
                <p className="font-semibold text-stone-900 dark:text-white">
                  Honest Offline Fallbacks
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  If Gemini is temporarily unreachable, curated offline explanations are clearly
                  labelled and assessments continue working.
                </p>
              </li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 dark:border-stone-800 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500 dark:text-stone-400">
          <p>VidyaSetu AI · Every Student. Every Language. Their Own Pace.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onStartLearning}
              className="hover:text-stone-900 dark:hover:text-stone-200 transition-colors"
            >
              Student Workspace
            </button>
            <button
              type="button"
              onClick={onOpenTeacherPortal}
              className="hover:text-stone-900 dark:hover:text-stone-200 transition-colors"
            >
              Teacher Portal
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-3">
      <div className="h-10 w-10 rounded-xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center">
        {icon}
      </div>
      <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-white">{title}</h3>
      <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">{description}</p>
    </div>
  );
}
