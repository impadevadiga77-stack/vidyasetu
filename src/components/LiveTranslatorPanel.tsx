import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Languages, Mic, MicOff, Trash2, Volume2 } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/curriculum';
import type { LanguageCode } from '../types/learning';

interface LiveTranslatorPanelProps {
  defaultTargetLanguage: LanguageCode;
}

const VOICE_OPTIONS = [
  { id: 'mirror', label: 'Mirror Speaker Voice (Default)' },
  { id: 'Kore', label: 'Kore (Clear Warm Voice)' },
  { id: 'Puck', label: 'Puck (Friendly Energetic Voice)' },
  { id: 'Zephyr', label: 'Zephyr (Calm Instructional Voice)' },
];

function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i += 1) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function pcm16Base64ToAudioBuffer(ctx: AudioContext, base64: string): AudioBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
  const audioBuffer = ctx.createBuffer(1, int16.length, 24000);
  const channel = audioBuffer.getChannelData(0);
  for (let i = 0; i < int16.length; i += 1) {
    channel[i] = int16[i] / 32768;
  }
  return audioBuffer;
}

export function LiveTranslatorPanel({ defaultTargetLanguage }: LiveTranslatorPanelProps) {
  const [targetLang, setTargetLang] = useState<LanguageCode>(defaultTargetLanguage);
  const [voiceName, setVoiceName] = useState<string>('mirror');
  const [connectionState, setConnectionState] = useState<
    'idle' | 'connecting' | 'live' | 'error'
  >('idle');
  const [statusMessage, setStatusMessage] = useState(
    'Ready for real-time speech-to-speech classroom translation powered by gemini-4-live-translate.'
  );
  const [inputTranscripts, setInputTranscripts] = useState<string[]>([]);
  const [outputTranscripts, setOutputTranscripts] = useState<string[]>([]);
  const [micLevel, setMicLevel] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const isLiveRef = useRef<boolean>(false);

  const stopAudioPlaybackQueue = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
  };

  const cleanupSession = () => {
    isLiveRef.current = false;
    stopAudioPlaybackQueue();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'stop' }));
        }
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    setMicLevel(0);
  };

  useEffect(() => {
    return () => {
      cleanupSession();
    };
  }, []);

  const startLiveTranslation = async () => {
    cleanupSession();
    setConnectionState('connecting');
    setStatusMessage('Requesting microphone and opening Gemini Live Translate session...');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Browser microphone API is unavailable in this environment.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      // Dedicated 16kHz input AudioContext and 24kHz output AudioContext per Gemini Live API spec
      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProto}//${window.location.host}/ws/translate`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start',
            targetLanguageCode: targetLang,
            voiceName,
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string;
            text?: string;
            audio?: string;
            error?: string;
            model?: string;
          };

          if (msg.type === 'ready') {
            isLiveRef.current = true;
            setConnectionState('live');
            const targetName =
              SUPPORTED_LANGUAGES.find((l) => l.code === targetLang)?.nativeName || targetLang;
            setStatusMessage(
              `Live speech translation active (${msg.model || 'gemini-4-live-translate'}) → ${targetName}. Speak clearly into your microphone.`
            );

            // Start 16kHz PCM microphone streaming once Live API session is ready
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (e) => {
              if (!isLiveRef.current || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
                return;
              }
              const channelData = e.inputBuffer.getChannelData(0);
              let peak = 0;
              for (let i = 0; i < channelData.length; i += 64) {
                const abs = Math.abs(channelData[i]);
                if (abs > peak) peak = abs;
              }
              setMicLevel(Math.min(100, Math.round(peak * 180)));

              const base64Pcm = float32ToPcm16Base64(channelData);
              wsRef.current.send(JSON.stringify({ type: 'audio', audio: base64Pcm }));
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          } else if (msg.type === 'inputTranscript' && msg.text) {
            setInputTranscripts((prev) => [...prev.slice(-14), msg.text!]);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            setOutputTranscripts((prev) => [...prev.slice(-14), msg.text!]);
          } else if (msg.type === 'audio' && msg.audio && outputCtxRef.current) {
            const ctx = outputCtxRef.current;
            if (ctx.state === 'suspended') {
              void ctx.resume();
            }
            const audioBuffer = pcm16Base64ToAudioBuffer(ctx, msg.audio);
            const source = ctx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(ctx.destination);

            const startAt = Math.max(ctx.currentTime + 0.02, nextStartTimeRef.current);
            source.start(startAt);
            nextStartTimeRef.current = startAt + audioBuffer.duration;
            activeSourcesRef.current.push(source);
            source.onended = () => {
              activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
            };
          } else if (msg.type === 'interrupted') {
            stopAudioPlaybackQueue();
          } else if (msg.type === 'error') {
            setConnectionState('error');
            setStatusMessage(msg.error || 'Live translation encountered a server error.');
            cleanupSession();
          } else if (msg.type === 'closed' && isLiveRef.current) {
            setConnectionState('idle');
            setStatusMessage('Live translation session ended.');
            cleanupSession();
          }
        } catch {
          // ignore malformed payload
        }
      };

      ws.onerror = () => {
        setConnectionState('error');
        setStatusMessage('WebSocket connection error reaching /ws/translate.');
        cleanupSession();
      };
    } catch (err) {
      setConnectionState('error');
      setStatusMessage(
        err instanceof Error
          ? err.message
          : 'Could not start live translation. Please allow microphone access.'
      );
      cleanupSession();
    }
  };

  const stopLiveTranslation = () => {
    cleanupSession();
    setConnectionState('idle');
    setStatusMessage('Live translation stopped. Choose a target language and start anytime.');
  };

  const targetLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === targetLang);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="space-y-1 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <Languages className="h-4 w-4" />
              <span>Real-Time Speech-to-Speech Classroom Bridge</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-stone-900 dark:text-white">
              Live Speech Translator
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-300">
              Speak naturally in English, Kannada, Hindi, or any supported regional language—teachers
              and students immediately hear and read the live translated explanation in their
              preferred language.
            </p>
          </div>

          <div className="text-right font-mono text-xs tabular-nums text-stone-500 dark:text-stone-400">
            <p>16kHz PCM In → 24kHz PCM Out</p>
            <p>Model: gemini-4-live-translate</p>
          </div>
        </div>

        {/* Language & Voice Config Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="space-y-1.5">
            <label
              htmlFor="translate-target-lang"
              className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
            >
              Translate Spoken Audio Into
            </label>
            <select
              id="translate-target-lang"
              value={targetLang}
              disabled={connectionState === 'live' || connectionState === 'connecting'}
              onChange={(e) => setTargetLang(e.target.value as LanguageCode)}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-sm font-medium text-stone-900 dark:text-stone-100 disabled:opacity-60"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} ({l.name})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="translate-voice"
              className="block text-xs font-semibold text-stone-700 dark:text-stone-300"
            >
              Output Voice
            </label>
            <select
              id="translate-voice"
              value={voiceName}
              disabled={connectionState === 'live' || connectionState === 'connecting'}
              onChange={(e) => setVoiceName(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3.5 py-2.5 text-sm font-medium text-stone-900 dark:text-stone-100 disabled:opacity-60"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            {connectionState === 'live' || connectionState === 'connecting' ? (
              <button
                type="button"
                onClick={stopLiveTranslation}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 transition-colors"
              >
                <MicOff className="h-4 w-4" />
                Stop Live Translation
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startLiveTranslation()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 transition-colors"
              >
                <Mic className="h-4 w-4" />
                Start Live Translation
              </button>
            )}
          </div>
        </div>

        {/* Live Status & Mic Level */}
        <div
          className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs ${
            connectionState === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
              : connectionState === 'live'
                ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                : 'border-stone-200 bg-[#FAF7F2] text-stone-700 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {connectionState === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <Volume2 className="h-4 w-4 shrink-0" />
            )}
            <span>{statusMessage}</span>
          </div>

          {connectionState === 'live' && (
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono">Mic</span>
              <div className="w-24 h-2 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-100"
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live Bidirectional Transcripts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-3 min-h-[240px] flex flex-col">
          <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2.5">
            <h2 className="font-display text-sm font-bold text-stone-900 dark:text-white">
              Spoken Input Transcript (Auto-Detected)
            </h2>
            {inputTranscripts.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setInputTranscripts([]);
                  setOutputTranscripts([]);
                }}
                aria-label="Clear translation transcripts"
                className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900 dark:hover:text-stone-200"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
          <div className="flex-1 space-y-2 text-sm text-stone-700 dark:text-stone-300">
            {inputTranscripts.length === 0 ? (
              <p className="text-xs text-stone-400 dark:text-stone-500 pt-4">
                Start live translation and speak a classroom explanation (e.g., “To add 1/2 and 1/4,
                first make the denominator 4”). Your spoken words will transcribe here live.
              </p>
            ) : (
              inputTranscripts.map((line, idx) => (
                <p key={idx} className="leading-relaxed">
                  {line}
                </p>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-5 space-y-3 min-h-[240px] flex flex-col">
          <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-2.5">
            <h2 className="font-display text-sm font-bold text-indigo-800 dark:text-indigo-300">
              Live Translation ({targetLangObj?.nativeName} · {targetLangObj?.name})
            </h2>
          </div>
          <div className="flex-1 space-y-2 text-sm text-stone-900 dark:text-stone-100">
            {outputTranscripts.length === 0 ? (
              <p className="text-xs text-stone-400 dark:text-stone-500 pt-4">
                Translated speech plays automatically through your speakers at 24kHz PCM while the
                live translated transcript appears here.
              </p>
            ) : (
              outputTranscripts.map((line, idx) => (
                <p key={idx} className="leading-relaxed font-medium">
                  {line}
                </p>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
