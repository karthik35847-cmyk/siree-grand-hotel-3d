import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownRight } from 'lucide-react';
import { HotelExteriorScene } from '../three/HotelExteriorScene';
import { HOTEL_INFO } from '../../data/hotelData';

gsap.registerPlugin(ScrollTrigger);

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const [inView, setInView] = useState(true);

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
        y: 34,
        opacity: 0,
        duration: 1.15,
        stagger: 0.14,
        ease: 'power3.out',
        delay: 0.25,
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
          y: -64,
          opacity: 0.18,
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
      className="relative flex min-h-[100svh] w-full flex-col justify-end overflow-hidden bg-[#121110]"
    >
      {/* Full-screen interactive 3D hotel exterior with automatic non-WebGL fallback */}
      <HotelExteriorScene scrollProgressRef={scrollProgressRef} inView={inView} />

      {/* Editorial hero foreground composition */}
      <div
        ref={contentRef}
        className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-16 pt-32 sm:px-8 md:pb-24"
      >
        <div className="max-w-3xl">
          <p className="hero-reveal mb-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.34em] text-[#E2C997]">
            <span className="inline-block h-px w-10 bg-[#C9A96E]" aria-hidden="true" />
            {HOTEL_INFO.area} · {HOTEL_INFO.pinCode}
          </p>

          <h1 className="hero-reveal font-display text-5xl font-normal leading-[0.98] tracking-[0.06em] text-[#F3EDE2] sm:text-6xl md:text-7xl lg:text-[5.5rem]">
            Siree Grand
            <span className="block italic text-[#E2C997]/95">Hotel</span>
          </h1>

          <p className="hero-reveal mt-6 max-w-xl text-sm font-light leading-relaxed tracking-[0.02em] text-[#DFD6C7]/90 sm:text-base">
            A calm architectural hospitality concept designed for Mangalam, Tirupati.
            All room rates, facilities, contact details, and availability remain provisional
            pending owner verification.
          </p>

          <div className="hero-reveal mt-9 flex flex-col gap-3.5 sm:flex-row sm:items-center sm:gap-5">
            <a
              href="#rooms"
              id="hero-explore-rooms-btn"
              className="group inline-flex items-center justify-center gap-3 bg-[#C9A96E] px-7 py-4 text-xs font-medium uppercase tracking-[0.24em] text-[#121110] transition-all duration-300 hover:bg-[#E2C997]"
            >
              Explore Rooms
              <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </a>
            <a
              href="#booking"
              id="hero-check-availability-btn"
              className="inline-flex items-center justify-center border border-[#F3EDE2]/40 bg-[#121110]/35 px-7 py-4 text-xs font-normal uppercase tracking-[0.24em] text-[#F3EDE2] backdrop-blur-sm transition-all duration-300 hover:border-[#C9A96E] hover:text-[#E2C997]"
            >
              Check Availability
            </a>
          </div>
        </div>
      </div>

      {/* Subtle architectural scroll cue */}
      <div className="pointer-events-none relative z-10 mx-auto hidden w-full max-w-7xl items-center justify-between px-8 pb-7 md:flex">
        <span className="text-[10px] uppercase tracking-[0.3em] text-[#A49A8C]">
          Interactive 3D Architectural Preview · Move pointer to drift
        </span>
        <div className="flex items-center gap-3">
          <span className="text-[10px] uppercase tracking-[0.28em] text-[#DFD6C7]/75">
            Scroll to discover
          </span>
          <span className="relative h-8 w-px overflow-hidden bg-[#F3EDE2]/20">
            <span className="animate-scroll-line absolute inset-x-0 top-0 h-5 bg-[#C9A96E]" />
          </span>
        </div>
      </div>
    </section>
  );
}
