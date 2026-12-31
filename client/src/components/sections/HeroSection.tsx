import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownRight, Box, Moon, Sunset, Sparkles } from 'lucide-react';
import {
  HotelExteriorScene,
  type HeroCameraAngle,
  type HeroLightingMood,
} from '../three/HotelExteriorScene';
import { HOTEL_INFO } from '../../data/hotelData';

gsap.registerPlugin(ScrollTrigger);

const LIGHTING_OPTIONS: { id: HeroLightingMood; label: string; shortLabel: string; icon: typeof Moon }[] = [
  { id: 'bluehour', label: 'Blue Hour', shortLabel: 'Blue', icon: Moon },
  { id: 'dusk', label: 'Golden Dusk', shortLabel: 'Dusk', icon: Sunset },
  { id: 'night', label: 'Night', shortLabel: 'Night', icon: Sparkles },
];

const ANGLE_OPTIONS: { id: HeroCameraAngle; label: string }[] = [
  { id: 'arrival', label: 'Arrival' },
  { id: 'facade', label: 'Facade' },
  { id: 'aerial', label: 'Aerial' },
];

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const [inView, setInView] = useState(true);
  const [mood, setMood] = useState<HeroLightingMood>('bluehour');
  const [cameraAngle, setCameraAngle] = useState<HeroCameraAngle>('arrival');

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.02 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 36,
        opacity: 0,
        duration: 1.15,
        stagger: 0.13,
        ease: 'power3.out',
        delay: 1.05,
      });

      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });

      if (contentRef.current) {
        gsap.to(contentRef.current, {
          y: -60,
          opacity: 0.14,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative flex min-h-[100svh] w-full flex-col justify-end overflow-hidden bg-[#0e1118]"
    >
      {/* Full-screen interactive 3D hotel exterior with lighting moods, angles & WebGL fallback */}
      <HotelExteriorScene
        scrollProgressRef={scrollProgressRef}
        inView={inView}
        mood={mood}
        cameraAngle={cameraAngle}
      />

      {/* Fine champagne vertical editorial framing line on wide screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-8 top-28 bottom-28 z-10 hidden w-px bg-gradient-to-b from-transparent via-[#C9A96E]/28 to-transparent xl:block"
      />

      {/* Editorial hero foreground composition */}
      <div
        ref={contentRef}
        className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-8 pt-32 sm:px-8 md:pb-12"
      >
        <div className="max-w-3xl">
          <p className="hero-reveal mb-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.34em] text-[#E2C997]">
            <span className="inline-block h-px w-10 bg-[#C9A96E]" aria-hidden="true" />
            {HOTEL_INFO.area} · {HOTEL_INFO.pinCode}
          </p>

          <h1 className="hero-reveal font-display text-5xl font-normal leading-[0.94] tracking-[0.055em] text-[#F3EDE2] sm:text-6xl md:text-7xl lg:text-[5.9rem]">
            Siree Grand
            <span className="block italic text-[#E2C997]">Hotel</span>
          </h1>

          <p className="hero-reveal mt-6 max-w-xl text-sm font-light leading-7 tracking-[0.015em] text-[#DFD6C7]/90 sm:text-[15px]">
            An architectural 3D hospitality preview crafted for Mangalam, Tirupati.
            Room tariffs, facilities, contact details, and availability remain provisional
            pending owner verification.
          </p>

          <div className="hero-reveal mt-8 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <a
              href="#rooms"
              id="hero-explore-rooms-btn"
              className="group inline-flex min-h-[50px] items-center justify-center gap-3 bg-[#C9A96E] px-8 py-3.5 text-xs font-medium uppercase tracking-[0.24em] text-[#121110] transition-all duration-300 hover:bg-[#E2C997]"
            >
              Explore Rooms
              <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </a>
            <a
              href="#booking"
              id="hero-check-availability-btn"
              className="inline-flex min-h-[50px] items-center justify-center border border-[#F3EDE2]/45 bg-[#121110]/40 px-8 py-3.5 text-xs font-normal uppercase tracking-[0.24em] text-[#F3EDE2] backdrop-blur-sm transition-all duration-300 hover:border-[#C9A96E] hover:text-[#E2C997]"
            >
              Check Availability
            </a>
            <a
              href="#room-3d"
              id="hero-3d-tour-btn"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 px-3 py-2 text-[11px] uppercase tracking-[0.24em] text-[#E2C997]/90 transition-colors hover:text-[#F3EDE2]"
            >
              <Box className="h-3.5 w-3.5" />
              3D Suite Tour
            </a>
          </div>
        </div>
      </div>

      {/* Interactive 3D scene control bar + scroll cue */}
      <div className="hero-reveal relative z-10 border-t border-[#F3EDE2]/10 bg-[#121110]/48 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-3">
            {/* Lighting mood toggle */}
            <div className="flex items-center gap-2.5" role="group" aria-label="3D exterior lighting mood">
              <span className="w-[74px] shrink-0 text-[9px] uppercase tracking-[0.22em] text-[#A49A8C] sm:w-auto">
                Atmosphere
              </span>
              <div className="flex border border-[#F3EDE2]/14 bg-[#121110]/55">
                {LIGHTING_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = mood === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMood(opt.id)}
                      aria-pressed={active}
                      aria-label={opt.label}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap px-3 text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#C9A96E] font-medium text-[#121110]'
                          : 'text-[#DFD6C7]/80 hover:text-[#E2C997]'
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span className="sm:hidden">{opt.shortLabel}</span>
                      <span className="hidden sm:inline">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Camera angle toggle */}
            <div className="flex items-center gap-2.5" role="group" aria-label="3D exterior camera viewpoint">
              <span className="w-[74px] shrink-0 text-[9px] uppercase tracking-[0.22em] text-[#A49A8C] sm:w-auto">
                Viewpoint
              </span>
              <div className="flex border border-[#F3EDE2]/14 bg-[#121110]/55">
                {ANGLE_OPTIONS.map((ang) => {
                  const active = cameraAngle === ang.id;
                  return (
                    <button
                      key={ang.id}
                      type="button"
                      onClick={() => setCameraAngle(ang.id)}
                      aria-pressed={active}
                      className={`min-h-[38px] whitespace-nowrap px-3 text-[10px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F3EDE2]/16 font-medium text-[#E2C997]'
                          : 'text-[#DFD6C7]/75 hover:text-[#F3EDE2]'
                      }`}
                    >
                      {ang.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Scroll indicator */}
          <a
            href="#about"
            className="hidden items-center gap-3 text-[10px] uppercase tracking-[0.28em] text-[#DFD6C7]/80 transition-colors hover:text-[#E2C997] lg:inline-flex"
          >
            <span>Scroll to discover</span>
            <span className="relative h-7 w-px overflow-hidden bg-[#F3EDE2]/20" aria-hidden="true">
              <span className="animate-scroll-line absolute inset-x-0 top-0 h-4 bg-[#C9A96E]" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
