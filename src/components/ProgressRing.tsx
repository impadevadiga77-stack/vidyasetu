interface ProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  tone?: 'indigo' | 'emerald' | 'amber' | 'rose';
}

const TONE_STROKES: Record<NonNullable<ProgressRingProps['tone']>, string> = {
  indigo: 'stroke-indigo-600 dark:stroke-indigo-400',
  emerald: 'stroke-emerald-600 dark:stroke-emerald-400',
  amber: 'stroke-amber-600 dark:stroke-amber-400',
  rose: 'stroke-rose-600 dark:stroke-rose-400',
};

export function ProgressRing({
  value,
  size = 76,
  strokeWidth = 7,
  label,
  sublabel,
  tone = 'indigo',
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-stone-200 dark:stroke-stone-800"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={`${TONE_STROKES[tone]} transition-all duration-500`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-sm font-semibold tabular-nums text-stone-900 dark:text-stone-100">
            {clamped}%
          </span>
        </div>
      </div>
      {label && (
        <span className="mt-1.5 text-xs font-medium text-stone-700 dark:text-stone-300">{label}</span>
      )}
      {sublabel && (
        <span className="text-[11px] text-stone-500 dark:text-stone-400">{sublabel}</span>
      )}
    </div>
  );
}
