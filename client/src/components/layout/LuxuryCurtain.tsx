import { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';
import { usePrefersReducedMotion } from '../../utils/webgl';

/**
 * Brief, refined hospitality entrance curtain that reveals the 3D twilight scene.
 * Automatically skipped when prefers-reduced-motion is enabled.
 */
export function LuxuryCurtain() {
  const reducedMotion = usePrefersReducedMotion();
  const [phase, setPhase] = useState<'loading' | 'exiting' | 'done'>(() =>
    reducedMotion ? 'done' : 'loading'
  );

  useEffect(() => {
    if (reducedMotion) return;
    const t1 = window.setTimeout(() => setPhase('exiting'), 950);
    const t2 = window.setTimeout(() => setPhase('done'), 1650);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [reducedMotion]);

  if (phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#0f0e0d] transition-all duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] ${
        phase === 'exiting' ? 'pointer-events-none opacity-0 -translate-y-4' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-5">
        <BrandMark className="h-14 w-14 transition-transform duration-700" />
        <div className="text-center">
          <p className="font-display text-2xl tracking-[0.28em] text-[#F3EDE2] sm:text-3xl">
            SIREE GRAND
          </p>
          <p className="mt-1.5 text-[10px] uppercase tracking-[0.38em] text-[#C9A96E]">
            Mangalam · Tirupati
          </p>
        </div>
        <div className="relative mt-2 h-px w-40 overflow-hidden bg-[#F3EDE2]/12">
          <div className="animate-curtain-line absolute inset-y-0 left-0 bg-[#C9A96E]" />
        </div>
      </div>
    </div>
  );
}
