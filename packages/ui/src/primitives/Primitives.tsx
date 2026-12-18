import React from 'react';

export interface PanelShellProps {
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}

export const PanelShell: React.FC<PanelShellProps> = ({
  children,
  className = '',
  ariaLabel,
}) => (
  <section
    aria-label={ariaLabel}
    className={`rounded-lg border border-slate-800/95 bg-[#0D1019] p-3.5 shadow-lg ${className}`}
  >
    {children}
  </section>
);

export interface RadialGaugeProps {
  score: number;
  label: string;
  testId?: string;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  score,
  label,
  testId,
}) => {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
      <svg
        className="w-28 h-28 -rotate-90"
        viewBox="0 0 108 108"
        aria-hidden="true"
      >
        <circle
          cx="54"
          cy="54"
          r={radius}
          fill="none"
          stroke="#1E2434"
          strokeWidth="9"
        />
        <circle
          cx="54"
          cy="54"
          r={radius}
          fill="none"
          stroke={score >= 85 ? '#D4FF00' : '#F59E0B'}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-500"
          style={{
            filter:
              score >= 85
                ? 'drop-shadow(0 0 8px rgba(212, 255, 0, 0.55))'
                : 'drop-shadow(0 0 8px rgba(245, 158, 11, 0.55))',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          data-testid={testId}
          className="font-[var(--font-display)] font-bold text-2xl leading-none text-white tabular-nums"
        >
          {score}%
        </span>
        <span className="text-[11px] text-slate-300 mt-0.5">{label}</span>
      </div>
    </div>
  );
};

export { ModalFrame, type ModalFrameProps } from './ModalFrame';
