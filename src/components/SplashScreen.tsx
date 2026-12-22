import { useEffect, useState } from 'react';
import { LumiLogo } from './LumiLogo.tsx';

interface SplashScreenProps {
  onComplete: () => void;
  reducedMotion?: boolean;
}

export function SplashScreen({ onComplete, reducedMotion = false }: SplashScreenProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeDelay = reducedMotion ? 180 : 620;
    const endDelay = reducedMotion ? 320 : 960;
    const t1 = window.setTimeout(() => setFading(true), fadeDelay);
    const t2 = window.setTimeout(onComplete, endDelay);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onComplete, reducedMotion]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F6F8FC] dark:bg-[#05070F] transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      onClick={onComplete}
      role="status"
      aria-label="Loading LUMI AI"
    >
      <div className="relative flex flex-col items-center gap-5">
        <div
          aria-hidden="true"
          className="h-28 w-28 rounded-full opacity-60"
          style={{
            background:
              'radial-gradient(circle, rgba(139,92,246,0.45) 0%, rgba(59,130,246,0.22) 45%, transparent 72%)',
          }}
        />
        <div className="-mt-28 flex flex-col items-center gap-3">
          <LumiLogo size="lg" showText={false} />
          <div className="text-center">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              LUMI AI
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Your interactive thinking companion
            </p>
          </div>
          <div className="mt-3 h-0.5 w-36 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <div
              className="h-full w-full origin-left bg-gradient-to-r from-violet-500 via-blue-500 to-cyan-400 transition-transform duration-700 ease-out"
              style={{ transform: fading ? 'scaleX(1)' : 'scaleX(0.72)' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
