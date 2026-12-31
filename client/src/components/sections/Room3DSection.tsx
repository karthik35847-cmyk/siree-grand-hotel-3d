import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Move3d, RotateCcw, Sun, Sunset, Moon } from 'lucide-react';
import type { RoomCameraPreset, RoomLightingMood } from '../three/SuiteInteriorScene';

const SuiteInteriorScene = lazy(() =>
  import('../three/SuiteInteriorScene').then((m) => ({ default: m.SuiteInteriorScene }))
);

const PRESETS: { id: RoomCameraPreset; label: string; note: string }[] = [
  { id: 'overview', label: 'Suite Overview', note: 'Elevated spatial layout showing bed, lounge & window' },
  { id: 'bed', label: 'Bed & Wall', note: 'Fluted dark walnut paneling & champagne-gold cove lighting' },
  { id: 'lounge', label: 'Lounge Corner', note: 'Curved bouclé armchair, marble table & floor lamp' },
  { id: 'window', label: 'Terrace View', note: 'Bronze-framed glass opening & woven charcoal drapes' },
];

const MOODS: { id: RoomLightingMood; label: string; shortLabel: string; icon: typeof Moon }[] = [
  { id: 'twilight', label: 'Twilight', shortLabel: 'Twilight', icon: Moon },
  { id: 'warm', label: 'Warm Evening', shortLabel: 'Warm', icon: Sunset },
  { id: 'morning', label: 'Morning', shortLabel: 'Morning', icon: Sun },
];

export function Room3DSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [preset, setPreset] = useState<RoomCameraPreset>('overview');
  const [mood, setMood] = useState<RoomLightingMood>('twilight');
  const [signal, setSignal] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '150px 0px', threshold: 0.02 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const selectPreset = (next: RoomCameraPreset) => {
    setPreset(next);
    setSignal((s) => s + 1);
  };

  return (
    <section
      id="room-3d"
      ref={sectionRef}
      className="relative border-t border-[#C9A96E]/12 bg-[#161412] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.32em] text-[#C9A96E]">
              <span className="h-px w-8 bg-[#C9A96E]/70" aria-hidden="true" />
              Interactive 3D Suite
            </p>
            <h2 className="mt-4 font-display text-4xl font-normal tracking-[0.03em] text-[#F3EDE2] sm:text-5xl">
              Explore the Concept Room in 3D
            </h2>
          </div>
          <p className="max-w-md text-xs leading-6 text-[#A49A8C]">
            Drag to rotate, pinch or scroll to zoom, and switch lighting moods or camera
            viewpoints. Illustrative architectural model pending verified hotel room layouts.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive 3D Viewport */}
          <div className="relative h-[380px] overflow-hidden border border-[#C9A96E]/22 bg-[#121110] sm:h-[480px] lg:col-span-9 lg:h-[540px]">
            <Suspense
              fallback={
                <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.24em] text-[#A49A8C]">
                  Loading 3D suite experience...
                </div>
              }
            >
              <SuiteInteriorScene
                preset={preset}
                mood={mood}
                transitionSignal={signal}
                inView={inView}
              />
            </Suspense>

            {/* Minimal floating instruction badge */}
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 bg-[#121110]/78 px-3.5 py-2 text-[10px] uppercase tracking-[0.2em] text-[#DFD6C7] backdrop-blur-sm">
              <Move3d className="h-3.5 w-3.5 text-[#C9A96E]" />
              Drag to orbit · Scroll to zoom
            </div>

            <button
              type="button"
              onClick={() => selectPreset('overview')}
              className="absolute right-4 top-4 inline-flex items-center gap-1.5 bg-[#121110]/78 px-3.5 py-2 text-[10px] uppercase tracking-[0.2em] text-[#DFD6C7] backdrop-blur-sm transition-colors hover:text-[#C9A96E] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset View
            </button>
          </div>

          {/* Controls sidebar */}
          <div className="flex flex-col justify-between border border-[#C9A96E]/16 bg-[#1b1816] p-6 lg:col-span-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#C9A96E]">Camera Angles</p>
              <div className="mt-4 flex flex-col gap-2">
                {PRESETS.map((p) => {
                  const active = preset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectPreset(p.id)}
                      className={`border px-4 py-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#C9A96E] bg-[#C9A96E]/14 text-[#F3EDE2]'
                          : 'border-[#F3EDE2]/10 bg-[#141210]/40 text-[#DFD6C7]/80 hover:border-[#C9A96E]/45'
                      }`}
                    >
                      <span className="block text-xs font-medium tracking-[0.06em]">{p.label}</span>
                      <span className="mt-1 block text-[11px] leading-4 text-[#A49A8C]">{p.note}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-7 border-t border-[#F3EDE2]/10 pt-6">
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#C9A96E]">Lighting Mood</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {MOODS.map((m) => {
                    const Icon = m.icon;
                    const active = mood === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        aria-label={m.label}
                        title={m.label}
                        onClick={() => setMood(m.id)}
                        className={`flex flex-col items-center gap-1.5 border py-2.5 text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                          active
                            ? 'border-[#C9A96E] bg-[#C9A96E] text-[#121110]'
                            : 'border-[#F3EDE2]/12 text-[#DFD6C7] hover:border-[#C9A96E]/50'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{m.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <p className="mt-6 border-t border-[#F3EDE2]/10 pt-4 text-[11px] leading-5 text-[#A49A8C]">
              Material palette preview: warm oak flooring, fluted dark walnut wall, ivory linens,
              and brushed champagne-gold lighting.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
