import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Globe,
  HelpCircle,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { CONCEPTS, CONCEPT_LIST, SUPPORTED_LANGUAGES } from '../data/curriculum';
import { buildCompactLearningMemory } from '../lib/adaptiveEngine';
import type {
  ConceptId,
  DifficultyLevel,
  LanguageCode,
  StudentProfile,
  TeacherPolicy,
  TutorActionType,
  TutorMessage,
  TutorStructuredReply,
} from '../types/learning';
import { MathFormula, RichMathText } from './MathText';

interface AiTutorPanelProps {
  profile: StudentProfile;
  policy: TeacherPolicy;
  activeConceptId: ConceptId;
  onChangeConcept: (cid: ConceptId) => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onAppendTutorMessages: (messages: TutorMessage[]) => void;
  onGeneratePracticeJump: (conceptId: ConceptId) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function AiTutorPanel({
  profile,
  policy,
  activeConceptId,
  onChangeConcept,
  onChangeLanguage,
  onAppendTutorMessages,
  onGeneratePracticeJump,
}: AiTutorPanelProps) {
  const [inputText, setInputText] = useState('');
  const [socraticMode, setSocraticMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [expandedHints, setExpandedHints] = useState<Record<string, boolean>>({});

  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const effectiveSocratic = policy.socraticOnly ? true : socraticMode;
  const conceptMastery = profile.mastery[activeConceptId];
  const effectiveDifficulty = Math.min(
    conceptMastery.currentDifficulty,
    policy.maxDifficulty
  ) as DifficultyLevel;
  const currentLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === profile.preferredLanguage);
  const subjectAllowed =
    policy.allowedSubjects.length === 0 ||
    policy.allowedSubjects.some((s) => s.toLowerCase() === profile.subject.toLowerCase());

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [profile.tutorMessages.length, loading]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const sendTutorRequest = async (promptText: string, actionType: TutorActionType) => {
    const cleanPrompt = promptText.trim();
    if (!cleanPrompt || loading) return;

    if (!policy.aiTutorEnabled) {
      setErrorBanner('Your teacher has paused the AI Tutor for this profile.');
      return;
    }
    if (!subjectAllowed) {
      setErrorBanner(
        `Your teacher has restricted AI tutoring to: ${policy.allowedSubjects.join(', ')}.`
      );
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorBanner(null);

    const studentMsg: TutorMessage = {
      id: `msg-s-${Date.now()}`,
      role: 'student',
      content: cleanPrompt,
      timestamp: new Date().toISOString(),
      language: profile.preferredLanguage,
      actionType,
    };

    const recentHistory = profile.tutorMessages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content.slice(0, 500),
    }));

    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: cleanPrompt,
          actionType,
          grade: profile.grade,
          language: profile.preferredLanguage,
          subject: profile.subject,
          conceptId: activeConceptId,
          difficulty: effectiveDifficulty,
          socraticMode: effectiveSocratic,
          compactMemory: buildCompactLearningMemory(profile, policy),
          recentHistory,
          teacherPolicy: {
            aiTutorEnabled: policy.aiTutorEnabled,
            socraticOnly: policy.socraticOnly,
            maxDifficulty: policy.maxDifficulty,
            allowedSubjects: policy.allowedSubjects,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Unable to reach AI Tutor right now.');
        return;
      }

      const structured = data as TutorStructuredReply;
      const tutorMsg: TutorMessage = {
        id: `msg-t-${Date.now()}`,
        role: 'tutor',
        content: structured.explanation,
        timestamp: new Date().toISOString(),
        language: structured.language,
        actionType,
        structured,
      };

      onAppendTutorMessages([studentMsg, tutorMsg]);
      if (actionType === 'chat') {
        setInputText('');
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setErrorBanner('Request cancelled.');
      } else {
        setErrorBanner(err instanceof Error ? err.message : 'Network error calling AI Tutor.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAction = (actionType: TutorActionType) => {
    const topic = CONCEPTS[activeConceptId].title;
    const prompts: Record<Exclude<TutorActionType, 'chat'>, string> = {
      explain_again: `Please explain ${topic} again in a fresh, clear way.`,
      make_simpler: `Make the explanation of ${topic} much simpler for me step by step.`,
      give_example: `Give me an everyday Indian real-life example of ${topic}.`,
      give_hint: `Give me just a small hint for solving ${topic} without giving away the final answer.`,
      test_understanding: `Ask me one quick question to test my understanding of ${topic}.`,
    };
    if (actionType !== 'chat') {
      void sendTutorRequest(prompts[actionType], actionType);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorBanner('Voice input is not supported in this browser. You can type in English, Kannada, Hindi, or mixed language.');
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = currentLangObj?.speechLocale || 'en-IN';
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setListening(false);
      setErrorBanner('Microphone capture could not be completed. Please type your question or check browser mic permissions.');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleReadAloud = (msgId: string, text: string, lang: LanguageCode) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setErrorBanner('Read Aloud (Speech Synthesis) is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    if (speakingId === msgId) {
      setSpeakingId(null);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const locale = SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.speechLocale || 'en-IN';
    utterance.lang = locale;
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()));
    if (matchingVoice) utterance.voice = matchingVoice;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const starterChips = [
    'Fractions andre enu?',
    'What is 1/2 + 1/4?',
    '2/3 + 1/6 kaise solve karein?',
    'Why do we need a common denominator?',
  ];

  return (
    <div className="space-y-5">
      {/* Top Tutor Control Bar */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h1 className="font-display text-xl font-bold text-stone-900 dark:text-white">
              Multilingual Socratic AI Tutor
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Remembers your mastery ({conceptMastery.score}% in {CONCEPTS[activeConceptId].title})
              and adapts explanations across English, Kannada, Hindi &amp; mixed language.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Topic Picker */}
            <label className="sr-only" htmlFor="tutor-concept-select">
              Current Topic
            </label>
            <select
              id="tutor-concept-select"
              value={activeConceptId}
              onChange={(e) => onChangeConcept(e.target.value as ConceptId)}
              className="rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 pl-3 pr-8 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100"
            >
              {CONCEPT_LIST.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            {/* Change Language mid-conversation without losing context */}
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-2.5 py-1.5">
              <Globe className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <label className="sr-only" htmlFor="tutor-lang-select">
                Change Language
              </label>
              <select
                id="tutor-lang-select"
                value={profile.preferredLanguage}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                className="bg-transparent text-xs font-semibold text-stone-800 dark:text-stone-100 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.name})
                  </option>
                ))}
              </select>
            </div>

            {/* Socratic Mode Toggle */}
            <button
              type="button"
              disabled={policy.socraticOnly}
              onClick={() => setSocraticMode((prev) => !prev)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                effectiveSocratic
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-800 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200'
                  : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300'
              }`}
            >
              Socratic Mode: {effectiveSocratic ? 'ON' : 'OFF'}
              {policy.socraticOnly ? ' (Teacher Locked)' : ''}
            </button>
          </div>
        </div>

        {/* Interactive Pedagogy Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-stone-100 dark:border-stone-800">
          <ActionButton
            icon={<RefreshCw className="h-3.5 w-3.5" />}
            label="Explain Again"
            disabled={loading || !policy.aiTutorEnabled}
            onClick={() => handleQuickAction('explain_again')}
          />
          <ActionButton
            icon={<BookOpen className="h-3.5 w-3.5" />}
            label="Make It Simpler"
            disabled={loading || !policy.aiTutorEnabled}
            onClick={() => handleQuickAction('make_simpler')}
          />
          <ActionButton
            icon={<Sparkles className="h-3.5 w-3.5" />}
            label="Give Me an Example"
            disabled={loading || !policy.aiTutorEnabled}
            onClick={() => handleQuickAction('give_example')}
          />
          <ActionButton
            icon={<Lightbulb className="h-3.5 w-3.5" />}
            label="Give Me a Hint"
            disabled={loading || !policy.aiTutorEnabled}
            onClick={() => handleQuickAction('give_hint')}
          />
          <ActionButton
            icon={<HelpCircle className="h-3.5 w-3.5" />}
            label="Test My Understanding"
            disabled={loading || !policy.aiTutorEnabled}
            onClick={() => handleQuickAction('test_understanding')}
          />
          <button
            type="button"
            onClick={() => onGeneratePracticeJump(activeConceptId)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
          >
            Generate Practice →
          </button>
        </div>
      </div>

      {/* Teacher Policy Restriction Notice */}
      {(!policy.aiTutorEnabled || !subjectAllowed) && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-5 flex items-start gap-3 text-sm text-rose-900 dark:text-rose-200">
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Teacher Restriction Active</p>
            <p className="text-xs mt-1">
              {!policy.aiTutorEnabled
                ? 'Your teacher has disabled the AI Tutor for this profile. You can continue using the validated Adaptive Practice and Diagnostic modules.'
                : `Tutoring is restricted to allowed subjects: ${policy.allowedSubjects.join(', ')}.`}
            </p>
          </div>
        </div>
      )}

      {errorBanner && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Conversation Feed */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 flex flex-col min-h-[430px] max-h-[620px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {profile.tutorMessages.length === 0 ? (
            <div className="py-10 text-center space-y-4 max-w-lg mx-auto">
              <p className="font-display text-lg font-bold text-stone-900 dark:text-white">
                Ask anything about {CONCEPTS[activeConceptId].title} in {currentLangObj?.nativeName}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Try mixed-language questions like “Fractions andre enu?” or ask about a specific
                problem. In Socratic mode, VidyaSetu guides you step-by-step instead of spoiling the
                answer.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {starterChips.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={!policy.aiTutorEnabled || loading}
                    onClick={() => void sendTutorRequest(q, 'chat')}
                    className="rounded-xl border border-stone-200 dark:border-stone-700 bg-[#FAF7F2] dark:bg-stone-950 px-3.5 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:border-indigo-400 transition-colors"
                  >
                    “{q}”
                  </button>
                ))}
              </div>
            </div>
          ) : (
            profile.tutorMessages.map((msg) => {
              if (msg.role === 'student') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-xl rounded-2xl bg-indigo-700 text-white px-4 py-3 text-sm space-y-1">
                      <p className="leading-relaxed">{msg.content}</p>
                      <p className="text-[11px] text-indigo-200 text-right">
                        {msg.language.toUpperCase()} ·{' '}
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                );
              }

              const st = msg.structured;
              const hintVisible = Boolean(expandedHints[msg.id]);

              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-2xl w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FAF7F2] dark:bg-stone-950/70 p-5 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <span>
                        VidyaSetu AI · {st?.concept || CONCEPTS[activeConceptId].title} · Level{' '}
                        {st?.difficulty ?? effectiveDifficulty}
                      </span>
                      <span
                        className={
                          st?.source === 'curated-fallback'
                            ? 'font-semibold text-amber-700 dark:text-amber-400'
                            : 'font-mono text-[11px] text-emerald-700 dark:text-emerald-400'
                        }
                      >
                        {st?.source === 'curated-fallback'
                          ? 'Curated Offline Fallback (Not Live AI)'
                          : `Live Gemini · ${st?.modelUsed || 'gemini-4'} (${st?.latencyMs ?? 0}ms)`}
                      </span>
                    </div>

                    <div className="text-sm leading-relaxed text-stone-800 dark:text-stone-100">
                      <RichMathText text={msg.content} />
                    </div>

                    {st?.mathLatex && (
                      <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-4 py-3 text-center">
                        <MathFormula latex={st.mathLatex} block />
                      </div>
                    )}

                    {st?.everydayExample && (
                      <div className="rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-3.5 text-xs text-stone-700 dark:text-stone-300">
                        <strong className="font-semibold text-stone-900 dark:text-white">
                          Everyday Example:{' '}
                        </strong>
                        {st.everydayExample}
                      </div>
                    )}

                    {st?.socraticQuestion && (
                      <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/60 p-3.5 text-xs text-indigo-950 dark:text-indigo-200">
                        <strong className="font-semibold">Your Turn to Think: </strong>
                        {st.socraticQuestion}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200/80 dark:border-stone-800">
                      <div className="flex flex-wrap items-center gap-3">
                        {st?.hint && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedHints((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                            }
                            className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                          >
                            {hintVisible ? 'Hide Hint' : 'Show Hint'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleReadAloud(
                              msg.id,
                              `${msg.content} ${st?.socraticQuestion || ''}`,
                              msg.language
                            )
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-indigo-700 dark:hover:text-indigo-300"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          {speakingId === msg.id ? 'Stop Reading' : 'Read Aloud'}
                        </button>
                      </div>

                      {st?.recommendationReason && (
                        <span className="text-[11px] text-stone-500 dark:text-stone-400">
                          Why: {st.recommendationReason}
                        </span>
                      )}
                    </div>

                    {hintVisible && st?.hint && (
                      <p className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 px-3 py-2 text-xs text-amber-950 dark:text-amber-200">
                        <strong className="font-semibold">Hint: </strong>
                        {st.hint}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF7F2] dark:bg-stone-950 p-4 max-w-md">
              <div className="flex items-center gap-2.5 text-xs text-stone-700 dark:text-stone-300">
                <Loader2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400 animate-spin" />
                <span>Thinking in {currentLangObj?.nativeName} with Gemini...</span>
              </div>
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
              >
                <Square className="h-3 w-3" />
                Cancel
              </button>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendTutorRequest(inputText, 'chat');
          }}
          className="border-t border-stone-200 dark:border-stone-800 p-4 flex items-center gap-2.5"
        >
          <button
            type="button"
            onClick={handleVoiceInput}
            aria-label={listening ? 'Stop voice input' : 'Start voice input'}
            disabled={!policy.aiTutorEnabled || loading}
            className={`rounded-xl p-2.5 border transition-colors shrink-0 ${
              listening
                ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <label className="sr-only" htmlFor="tutor-chat-input">
            Ask VidyaSetu AI a question
          </label>
          <input
            id="tutor-chat-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={!policy.aiTutorEnabled || !subjectAllowed || loading}
            placeholder={
              profile.preferredLanguage === 'kn'
                ? 'ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಕೇಳಿ (ಉದಾ: Fractions andre enu? ಅಥವಾ 1/2 + 1/4)'
                : profile.preferredLanguage === 'hi'
                  ? 'अपना प्रश्न पूछें (उदा: 1/2 + 1/4 कैसे जोड़ें?)'
                  : 'Ask a math question or reply to the tutor...'
            }
            maxLength={800}
            className="flex-1 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-4 py-2.5 text-sm text-stone-900 dark:text-stone-100 disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={!policy.aiTutorEnabled || !subjectAllowed || loading || !inputText.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </div>

      <p className="text-[11px] text-stone-500 dark:text-stone-400">
        AI Transparency Notice: VidyaSetu AI uses Gemini to personalize explanations and examples,
        and responses may occasionally contain mistakes. Formal mastery scores are computed only
        from verified curriculum assessments.
      </p>
    </div>
  );
}

function ActionButton({
  icon,
  label,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF7F2] dark:bg-stone-950 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 disabled:opacity-50 transition-colors whitespace-nowrap"
    >
      {icon}
      {label}
    </button>
  );
}
