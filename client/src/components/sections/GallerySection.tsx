import { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { GALLERY_ITEMS } from '../../data/hotelData';
import type { GalleryItem } from '../../types';

const FILTERS: Array<'All' | GalleryItem['category']> = [
  'All',
  'Exterior',
  'Bedrooms',
  'Reception',
  'Spaces',
];

export function GallerySection() {
  const [filter, setFilter] = useState<'All' | GalleryItem['category']>('All');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const visible =
    filter === 'All' ? GALLERY_ITEMS : GALLERY_ITEMS.filter((item) => item.category === filter);

  useEffect(() => {
    if (selectedIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight') setSelectedIndex((i) => (i === null ? null : (i + 1) % visible.length));
      if (e.key === 'ArrowLeft') setSelectedIndex((i) => (i === null ? null : (i - 1 + visible.length) % visible.length));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedIndex, visible.length]);

  const activeItem = selectedIndex !== null ? visible[selectedIndex] : null;

  return (
    <section
      id="gallery"
      className="border-t border-[#C9A96E]/12 bg-[#161412] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.32em] text-[#C9A96E]">
              <span className="h-px w-8 bg-[#C9A96E]/70" aria-hidden="true" />
              Visual Gallery
            </p>
            <h2 className="mt-4 font-display text-4xl font-normal tracking-[0.03em] text-[#F3EDE2] sm:text-5xl">
              Concept Architecture & Interiors
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 md:flex-nowrap md:shrink-0" role="tablist" aria-label="Filter gallery">
            {FILTERS.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={filter === cat}
                onClick={() => {
                  setFilter(cat);
                  setSelectedIndex(null);
                }}
                className={`whitespace-nowrap border px-3.5 py-2 text-[11px] uppercase tracking-[0.18em] transition-colors cursor-pointer ${
                  filter === cat
                    ? 'border-[#C9A96E] bg-[#C9A96E] text-[#121110]'
                    : 'border-[#F3EDE2]/15 text-[#DFD6C7] hover:border-[#C9A96E]/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-4 text-xs text-[#A49A8C]">
          All images below are original architectural concept visualizations created for this preview.
          They will be replaced with owner-approved photography once verified.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className="group relative overflow-hidden border border-[#C9A96E]/14 bg-[#121110] text-left cursor-pointer"
            >
              <img
                src={item.image}
                alt={`${item.title} — Siree Grand Hotel, Mangalam, Tirupati concept visualization`}
                width={1280}
                height={720}
                loading="lazy"
                decoding="async"
                className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121110]/90 via-[#121110]/15 to-transparent opacity-85 transition-opacity group-hover:opacity-100" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#C9A96E]">
                  {item.category}
                </p>
                <h3 className="mt-1 font-display text-xl text-[#F3EDE2]">{item.title}</h3>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      {activeItem && selectedIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090807]/94 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedIndex(null)}
        >
          <button
            type="button"
            aria-label="Close lightbox"
            onClick={() => setSelectedIndex(null)}
            className="absolute right-5 top-5 bg-[#121110]/85 p-3 text-[#F3EDE2] hover:text-[#C9A96E] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            aria-label="Previous image"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIndex((selectedIndex - 1 + visible.length) % visible.length);
            }}
            className="absolute left-4 top-1/2 -translate-y-1/2 bg-[#121110]/80 p-3 text-[#F3EDE2] hover:text-[#C9A96E] cursor-pointer"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <div
            className="w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeItem.image}
              alt={activeItem.title}
              className="max-h-[74svh] w-full object-contain"
            />
            <div className="mt-4 flex flex-col justify-between gap-2 text-center sm:flex-row sm:text-left">
              <div>
                <p className="font-display text-2xl text-[#F3EDE2]">{activeItem.title}</p>
                <p className="mt-0.5 text-xs text-[#A49A8C]">{activeItem.caption}</p>
              </div>
              <span className="text-xs uppercase tracking-[0.22em] text-[#C9A96E]">
                {selectedIndex + 1} / {visible.length}
              </span>
            </div>
          </div>

          <button
            type="button"
            aria-label="Next image"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIndex((selectedIndex + 1) % visible.length);
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-[#121110]/80 p-3 text-[#F3EDE2] hover:text-[#C9A96E] cursor-pointer"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </section>
  );
}
