import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HOTEL_INFO } from '../../data/hotelData';

gsap.registerPlugin(ScrollTrigger);

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.about-reveal', {
        y: 36,
        opacity: 0,
        duration: 1,
        stagger: 0.14,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 76%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative overflow-hidden border-t border-[#C9A96E]/12 bg-[#161412] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Narrative editorial column */}
          <div className="lg:col-span-5">
            <p className="about-reveal flex items-center gap-3 text-[11px] uppercase tracking-[0.32em] text-[#C9A96E]">
              <span className="h-px w-8 bg-[#C9A96E]/70" aria-hidden="true" />
              About the Hotel
            </p>
            <h2 className="about-reveal mt-5 font-display text-4xl font-normal leading-[1.08] tracking-[0.03em] text-[#F3EDE2] sm:text-5xl">
              Quiet architecture shaped for restful stays in Tirupati.
            </h2>
            <p className="about-reveal mt-7 text-sm font-light leading-7 text-[#DFD6C7]/85 sm:text-[15px]">
              Prepared as the digital foundation for <strong className="font-medium text-[#F3EDE2]">{HOTEL_INFO.name}</strong>,
              a hotel accommodation concept in {HOTEL_INFO.area}, this website establishes a warm,
              international hospitality presence grounded in deep charcoal stone, dark walnut timber,
              warm ivory linens, and restrained champagne-gold lighting.
            </p>
            <p className="about-reveal mt-4 text-sm font-light leading-7 text-[#A49A8C]">
              Because this business listing has not yet been independently verified, the hotel
              story, year of founding, star classification, facilities, and photography displayed
              here are <span className="text-[#E2C997]">provisional concept placeholders</span>.
              Verified owner copy can replace every block seamlessly without changing the design.
            </p>

            {/* Provisional property facts grid */}
            <dl className="about-reveal mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-[#C9A96E]/18 pt-8">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.26em] text-[#A49A8C]">Category</dt>
                <dd className="mt-1.5 font-display text-xl text-[#F3EDE2]">{HOTEL_INFO.category}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.26em] text-[#A49A8C]">Area / PIN</dt>
                <dd className="mt-1.5 font-display text-xl text-[#F3EDE2]">Mangalam · 517501</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.26em] text-[#A49A8C]">Listing Status</dt>
                <dd className="mt-1.5 text-sm text-[#E2C997]">Pending verification</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.26em] text-[#A49A8C]">Tariffs & Amenities</dt>
                <dd className="mt-1.5 text-sm text-[#DFD6C7]">Awaiting owner input</dd>
              </div>
            </dl>
          </div>

          {/* Architectural interior concept photography */}
          <div className="lg:col-span-7">
            <div className="about-reveal relative">
              <div className="overflow-hidden border border-[#C9A96E]/18 bg-[#211D1A]">
                <img
                  src="/images/lobby-reception.jpg"
                  alt="Siree Grand Hotel Mangalam Tirupati reception lobby interior concept visualization"
                  width={1152}
                  height={864}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-1000 hover:scale-[1.03]"
                />
              </div>
              {/* Subtle overlapping secondary gallery frame */}
              <div className="animate-ambient-float mt-5 hidden overflow-hidden border border-[#C9A96E]/25 bg-[#121110] p-1.5 shadow-2xl sm:block md:absolute md:-bottom-10 md:-left-10 md:mt-0 md:w-64">
                <img
                  src="/images/gallery-corridor.jpg"
                  alt="Siree Grand Hotel Tirupati evening corridor lighting concept visualization"
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <p className="mt-4 text-right text-[11px] italic text-[#A49A8C]">
                Concept visualization — awaiting owner-approved interior photography.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
