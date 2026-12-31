import { MapPin, Navigation } from 'lucide-react';
import { HOTEL_INFO } from '../../data/hotelData';

export function LocationSection() {
  return (
    <section
      id="location"
      className="border-t border-[#C9A96E]/12 bg-[#121110] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.32em] text-[#C9A96E]">
              <span className="h-px w-8 bg-[#C9A96E]/70" aria-hidden="true" />
              Location
            </p>
            <h2 className="mt-4 font-display text-4xl font-normal tracking-[0.03em] text-[#F3EDE2] sm:text-5xl">
              {HOTEL_INFO.area}
            </h2>
            <p className="mt-5 text-sm font-light leading-7 text-[#DFD6C7]/85">
              Situated in the <strong className="font-medium text-[#F3EDE2]">Mangalam</strong> area of{' '}
              Tirupati, Andhra Pradesh, India (PIN {HOTEL_INFO.pinCode}).
            </p>

            <div className="mt-7 space-y-4 border-y border-[#C9A96E]/18 py-6 text-xs">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A96E]" />
                <div>
                  <p className="uppercase tracking-[0.22em] text-[#A49A8C]">Provisional Area</p>
                  <p className="mt-1 text-sm text-[#F3EDE2]">{HOTEL_INFO.fullAreaLabel}</p>
                  <p className="mt-1 text-[#A49A8C]">{HOTEL_INFO.streetAddressPlaceholder}</p>
                </div>
              </div>
            </div>

            <p className="mt-5 text-[11px] leading-5 text-[#A49A8C]">
              No exact Google Maps share link was supplied yet, so the map displays the general
              Mangalam, Tirupati (517501) locality. Provide the owner’s verified Google Maps URL
              to lock the exact building pin.
            </p>

            <a
              href={HOTEL_INFO.mapsSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              id="location-directions-btn"
              className="mt-7 inline-flex items-center gap-2.5 bg-[#C9A96E] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-[#121110] transition-colors hover:bg-[#E2C997]"
            >
              <Navigation className="h-4 w-4" />
              Get Directions
            </a>
          </div>

          <div className="lg:col-span-7">
            <div className="relative overflow-hidden border border-[#C9A96E]/22 bg-[#1b1816]">
              {/* Visible graceful fallback when external map embeds are blocked or offline */}
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                <MapPin className="h-8 w-8 text-[#C9A96E]/70" aria-hidden="true" />
                <p className="mt-3 font-display text-2xl text-[#F3EDE2]">{HOTEL_INFO.area}</p>
                <p className="mt-1 text-xs text-[#A49A8C]">
                  {HOTEL_INFO.state} · PIN {HOTEL_INFO.pinCode}
                </p>
                <p className="mt-3 max-w-xs text-[11px] leading-5 text-[#A49A8C]">
                  Interactive map loads when connected online. Use the Get Directions button to
                  open Google Maps directly.
                </p>
              </div>
              <iframe
                title="Mangalam, Tirupati 517501 locality map"
                src={HOTEL_INFO.mapsEmbedUrl}
                className="relative z-10 h-[360px] w-full grayscale-[45%] contrast-[1.05] invert-[90%] hue-rotate-180 sm:h-[430px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <p className="mt-3 text-right text-[11px] italic text-[#A49A8C]">
              General locality map for Mangalam, Tirupati 517501 — exact building pin awaiting verification.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
