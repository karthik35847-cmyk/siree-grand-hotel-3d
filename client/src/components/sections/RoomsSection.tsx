import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ChevronLeft, ChevronRight, Users, X } from 'lucide-react';
import type { HotelRoom } from '../../types';

gsap.registerPlugin(ScrollTrigger);

interface RoomsSectionProps {
  rooms: HotelRoom[];
  onSelectRoomForBooking: (roomId: string) => void;
}

export function RoomsSection({ rooms, onSelectRoomForBooking }: RoomsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeRoom, setActiveRoom] = useState<HotelRoom | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.room-card-reveal', {
        y: 36,
        opacity: 0,
        duration: 0.95,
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
  }, [rooms.length]);

  const handleCardMove = (e: React.MouseEvent<HTMLElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(1000px) rotateY(${x * 5}deg) rotateX(${-y * 4}deg) translateY(-4px)`;
  };

  const handleCardLeave = (e: React.MouseEvent<HTMLElement>) => {
    e.currentTarget.style.transform = '';
  };

  const openRoom = (room: HotelRoom) => {
    setActiveRoom(room);
    setSlideIdx(0);
  };

  const activeImages = activeRoom
    ? activeRoom.gallery?.length
      ? activeRoom.gallery
      : [activeRoom.imageUrl]
    : [];

  useEffect(() => {
    if (!activeRoom) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveRoom(null);
      if (activeImages.length > 1 && e.key === 'ArrowRight') {
        setSlideIdx((i) => (i + 1) % activeImages.length);
      }
      if (activeImages.length > 1 && e.key === 'ArrowLeft') {
        setSlideIdx((i) => (i - 1 + activeImages.length) % activeImages.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [activeRoom, activeImages.length]);

  return (
    <section
      id="rooms"
      ref={sectionRef}
      className="relative border-t border-[#C9A96E]/12 bg-[#121110] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.32em] text-[#C9A96E]">
              <span className="h-px w-8 bg-[#C9A96E]/70" aria-hidden="true" />
              Rooms & Suites
            </p>
            <h2 className="mt-4 font-display text-4xl font-normal tracking-[0.03em] text-[#F3EDE2] sm:text-5xl">
              Accommodations Preview
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-6 text-[#A49A8C]">
            Sample room categories presented for layout review. Final room types, amenities,
            photographs, and nightly tariffs await owner confirmation.
          </p>
        </div>

        {/* Interactive room cards */}
        <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => (
            <article
              key={room.id}
              onMouseMove={handleCardMove}
              onMouseLeave={handleCardLeave}
              className="room-card-reveal group flex flex-col border border-[#C9A96E]/16 bg-[#181614] transition-transform duration-300 ease-out will-change-transform hover:border-[#C9A96E]/45"
            >
              <button
                type="button"
                onClick={() => openRoom(room)}
                className="relative block overflow-hidden text-left cursor-pointer"
                aria-label={`View gallery and details for ${room.name}`}
              >
                <img
                  src={room.imageUrl}
                  alt={`${room.name} — Siree Grand Hotel, Mangalam, Tirupati concept visualization`}
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#181614] via-transparent to-transparent opacity-70" />
                <span className="absolute left-4 top-4 bg-[#121110]/80 px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-[#E2C997] backdrop-blur-sm">
                  {room.isProvisional ? 'Pending Confirmation' : 'Verified'}
                </span>
              </button>

              <div className="flex flex-1 flex-col p-6">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#C9A96E]/90">
                  {room.category}
                </p>
                <h3 className="mt-2 font-display text-2xl font-normal text-[#F3EDE2]">
                  {room.name}
                </h3>
                <p className="mt-3 flex-1 text-xs leading-6 text-[#A49A8C]">
                  {room.shortDescription}
                </p>

                <div className="mt-6 flex items-center justify-between border-t border-[#F3EDE2]/10 pt-4 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#DFD6C7]">
                    <Users className="h-3.5 w-3.5 text-[#C9A96E]" />
                    Up to {room.maxGuests} guests
                  </span>
                  <span className="font-medium text-[#E2C997]">
                    {room.pricePerNight !== null
                      ? `₹${room.pricePerNight.toLocaleString('en-IN')} / night`
                      : 'Rate pending'}
                  </span>
                </div>

                <div className="mt-5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openRoom(room)}
                    className="flex-1 border border-[#F3EDE2]/22 py-3 text-[11px] uppercase tracking-[0.2em] text-[#F3EDE2] transition-colors hover:border-[#C9A96E] hover:text-[#E2C997] cursor-pointer"
                  >
                    Details & Gallery
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectRoomForBooking(room.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#C9A96E] py-3 text-[11px] font-medium uppercase tracking-[0.2em] text-[#121110] transition-colors hover:bg-[#E2C997] cursor-pointer"
                  >
                    Check Dates
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Room Detail & Gallery Modal */}
      {activeRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090807]/88 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-modal-title"
          onClick={() => setActiveRoom(null)}
        >
          <div
            className="relative max-h-[90svh] w-full max-w-4xl overflow-y-auto border border-[#C9A96E]/30 bg-[#181614]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveRoom(null)}
              aria-label="Close room details"
              className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center bg-[#121110]/85 text-[#F3EDE2] transition-colors hover:text-[#C9A96E] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative bg-[#121110]">
              <img
                src={activeImages[slideIdx] || activeRoom.imageUrl}
                alt={`${activeRoom.name} gallery view ${slideIdx + 1}`}
                className="aspect-[16/9] w-full object-cover"
              />
              {activeImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() => setSlideIdx((i) => (i - 1 + activeImages.length) % activeImages.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-[#121110]/75 p-2.5 text-[#F3EDE2] hover:text-[#C9A96E] cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setSlideIdx((i) => (i + 1) % activeImages.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-[#121110]/75 p-2.5 text-[#F3EDE2] hover:text-[#C9A96E] cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
                    {activeImages.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSlideIdx(i)}
                        aria-label={`View image ${i + 1}`}
                        className={`h-1.5 transition-all cursor-pointer ${
                          i === slideIdx ? 'w-8 bg-[#C9A96E]' : 'w-2 bg-[#F3EDE2]/45'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="p-6 sm:p-9">
              <div className="flex flex-col justify-between gap-4 border-b border-[#C9A96E]/15 pb-6 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.28em] text-[#C9A96E]">
                    {activeRoom.category}
                  </p>
                  <h3 id="room-modal-title" className="mt-2 font-display text-3xl text-[#F3EDE2] sm:text-4xl">
                    {activeRoom.name}
                  </h3>
                </div>
                <div className="sm:text-right">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#A49A8C]">Tariff</p>
                  <p className="mt-1 font-display text-2xl text-[#E2C997]">
                    {activeRoom.pricePerNight !== null
                      ? `₹${activeRoom.pricePerNight.toLocaleString('en-IN')} / night`
                      : 'Pending owner confirmation'}
                  </p>
                </div>
              </div>

              <p className="mt-6 text-sm leading-7 text-[#DFD6C7]/88">{activeRoom.description}</p>

              <div className="mt-7 grid grid-cols-1 gap-4 border-y border-[#F3EDE2]/10 py-5 text-xs sm:grid-cols-3">
                <div>
                  <span className="block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">Guests</span>
                  <span className="mt-1 block text-[#F3EDE2]">Up to {activeRoom.maxGuests} guests (sample)</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">Bedding</span>
                  <span className="mt-1 block text-[#F3EDE2]">{activeRoom.bedLabel}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">Floor Area</span>
                  <span className="mt-1 block text-[#F3EDE2]">{activeRoom.areaLabel}</span>
                </div>
              </div>

              <div className="mt-6">
                <p className="text-[10px] uppercase tracking-[0.26em] text-[#C9A96E]">Details & Notes</p>
                <ul className="mt-3 grid grid-cols-1 gap-2.5 text-xs text-[#DFD6C7]/85 sm:grid-cols-2">
                  {activeRoom.details.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#C9A96E]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setActiveRoom(null)}
                  className="border border-[#F3EDE2]/20 px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#DFD6C7] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = activeRoom.id;
                    setActiveRoom(null);
                    onSelectRoomForBooking(id);
                  }}
                  className="bg-[#C9A96E] px-7 py-3 text-xs font-medium uppercase tracking-[0.22em] text-[#121110] hover:bg-[#E2C997] cursor-pointer"
                >
                  Request This Room
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
