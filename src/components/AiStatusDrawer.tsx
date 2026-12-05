import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, RefreshCw, ShieldAlert, X } from 'lucide-react';
import type { AiDiagnosticStatus } from '../types/learning';

interface AiStatusDrawerProps {
  open: boolean;
  onClose: () => void;
  status: AiDiagnosticStatus | null;
  onRefreshStatus: (next: AiDiagnosticStatus) => void;
}

export function AiStatusDrawer({ open, onClose, status, onRefreshStatus }: AiStatusDrawerProps) {
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState<string | null>(null);
  const [testOk, setTestOk] = useState<boolean | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((data: AiDiagnosticStatus) => onRefreshStatus(data))
      .catch(() => {});
  }, [open, onRefreshStatus]);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestMessage(null);
    setTestOk(null);
    try {
      const res = await fetch('/api/ai/test-connection', { method: 'POST' });
      const data = await res.json();
      if (data.status) onRefreshStatus(data.status);
      setTestOk(Boolean(data.ok));
      setTestMessage(data.message || (data.ok ? 'Connection verified.' : 'Connection failed.'));
    } catch (err) {
      setTestOk(false);
      setTestMessage(err instanceof Error ? err.message : 'Network error reaching server.');
    } finally {
      setTesting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="AI Diagnostics Panel"
    >
      <div className="w-full max-w-md bg-white dark:bg-stone-900 border-l border-stone-200 dark:border-stone-800 h-full overflow-y-auto p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
              AI Diagnostics
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI diagnostics"
            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm text-stone-600 dark:text-stone-300">
          Inspect live server-side Gemini connectivity, active model routing, fallback state, and
          structured response validation. API credentials remain strictly on the server.
        </p>

        <button
          type="button"
          onClick={handleTestConnection}
          disabled={testing}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${testing ? 'animate-spin' : ''}`} />
          {testing ? 'Testing Gemini Connection...' : 'Test AI Connection'}
        </button>

        {testMessage && (
          <div
            className={`rounded-xl border p-3.5 text-sm flex items-start gap-2.5 ${
              testOk
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
            }`}
          >
            {testOk ? (
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
            ) : (
              <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
            )}
            <span>{testMessage}</span>
          </div>
        )}

        <dl className="divide-y divide-stone-200 dark:divide-stone-800 border border-stone-200 dark:border-stone-800 rounded-xl bg-[#FAF7F2]/60 dark:bg-stone-950/50">
          <Row
            label="Gemini Connection"
            value={
              status?.connected
                ? 'Connected (Verified)'
                : status?.configured
                  ? 'Configured (Run test to verify)'
                  : 'Not Configured'
            }
          />
          <Row label="Active Model" value={status?.activeModel || 'gemini-4-hydrogen'} mono />
          <Row label="Preferred Complex Model" value={status?.primaryModel || 'gemini-4-neon'} mono />
          <Row label="Routine / Fallback Model" value={status?.fallbackModel || 'gemini-4-hydrogen'} mono />
          <Row label="Live Translate Model" value={status?.liveTranslateModel || 'gemini-4-live-translate'} mono />
          <Row
            label="Fallback Status"
            value={status?.fallbackActive ? 'Active (Using fast Gemini 4 model)' : 'Standby'}
          />
          <Row
            label="Last Successful Request"
            value={status?.lastSuccessAt ? new Date(status.lastSuccessAt).toLocaleTimeString() : 'None yet'}
            mono
          />
          <Row
            label="Last Response Latency"
            value={status?.lastLatencyMs != null ? `${status.lastLatencyMs} ms` : '—'}
            mono
          />
          <Row
            label="Zod Validation Status"
            value={status?.lastValidationStatus || 'untested'}
          />
          <Row
            label="Requests / Cache Hits"
            value={`${status?.totalRequests ?? 0} / ${status?.cacheHits ?? 0}`}
            mono
          />
          <Row
            label="API Error Status"
            value={status?.lastError ? status.lastError : 'No errors recorded'}
          />
        </dl>

        <p className="text-xs text-stone-500 dark:text-stone-400 mt-auto">
          Note: Diagnostic assessments, the adaptive mastery engine, and the validated Class 6–8
          math question bank continue working deterministically even if Gemini is temporarily offline.
        </p>
      </div>
    </div>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
      <dt className="text-stone-500 dark:text-stone-400 shrink-0">{label}</dt>
      <dd
        className={`text-right text-stone-900 dark:text-stone-100 break-words ${
          mono ? 'font-mono text-xs tabular-nums' : 'font-medium'
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
