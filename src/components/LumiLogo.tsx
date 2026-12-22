interface LumiLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export function LumiLogo({ size = 'md', showText = true, className = '' }: LumiLogoProps) {
  const iconDim = size === 'sm' ? 24 : size === 'lg' ? 40 : 30;
  const textClass =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
        ? 'text-2xl'
        : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="lumiGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="50%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
          <radialGradient id="lumiCore" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#6D28D9" />
          </radialGradient>
        </defs>
        <ellipse
          cx="20"
          cy="20"
          rx="16"
          ry="7.5"
          transform="rotate(-28 20 20)"
          stroke="url(#lumiGrad)"
          strokeWidth="2.2"
          opacity="0.92"
        />
        <ellipse
          cx="20"
          cy="20"
          rx="16"
          ry="7.5"
          transform="rotate(32 20 20)"
          stroke="url(#lumiGrad)"
          strokeWidth="1.7"
          opacity="0.65"
        />
        <circle cx="20" cy="20" r="7.2" fill="url(#lumiCore)" />
      </svg>
      {showText && (
        <span className={`font-display font-semibold tracking-tight text-slate-900 dark:text-slate-100 ${textClass}`}>
          LUMI AI
        </span>
      )}
    </span>
  );
}
