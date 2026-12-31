import { Lock } from 'lucide-react';
import { HOTEL_INFO } from '../../data/hotelData';
import { BrandMark } from './BrandMark';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  return (
    <footer className="border-t border-[#C9A96E]/15 bg-[#0e0d0c] pt-16 pb-12 text-[#A49A8C]">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3.5">
              <BrandMark className="h-11 w-11" />
              <div>
                <p className="font-display text-2xl tracking-[0.18em] text-[#F3EDE2] sm:text-3xl">
                  {HOTEL_INFO.shortName}
                </p>
                <p className="mt-0.5 text-[10px] uppercase tracking-[0.34em] text-[#C9A96E]">
                  Siree Grand Hotel · Tirupati
                </p>
              </div>
            </div>
            <p className="mt-5 max-w-sm text-xs leading-6 text-[#A49A8C]">
              {HOTEL_INFO.fullAreaLabel}. {HOTEL_INFO.provisionalNote}
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#E2C997]">Explore</p>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li><a href="#about" className="hover:text-[#F3EDE2]">About Hotel</a></li>
              <li><a href="#rooms" className="hover:text-[#F3EDE2]">Rooms & Suites</a></li>
              <li><a href="#room-3d" className="hover:text-[#F3EDE2]">3D Room Experience</a></li>
              <li><a href="#booking" className="hover:text-[#F3EDE2]">Check Availability</a></li>
              <li><a href="#gallery" className="hover:text-[#F3EDE2]">Gallery</a></li>
              <li><a href="#location" className="hover:text-[#F3EDE2]">Location (Mangalam)</a></li>
              <li><a href="#contact" className="hover:text-[#F3EDE2]">Contact & Enquiries</a></li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#E2C997]">Contact (Pending)</p>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>Phone: {HOTEL_INFO.phonePlaceholder}</li>
              <li>Email: {HOTEL_INFO.emailPlaceholder}</li>
              <li>Address: {HOTEL_INFO.streetAddressPlaceholder}</li>
              <li>{HOTEL_INFO.fullAreaLabel}</li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#F3EDE2]/8 pt-6 text-[11px] sm:flex-row sm:items-center">
          <p>© {CURRENT_YEAR} Siree Grand Hotel — Concept Preview (Unverified Listing).</p>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 text-[#A49A8C] transition-colors hover:text-[#C9A96E] cursor-pointer"
          >
            <Lock className="h-3 w-3" />
            Protected Admin Dashboard
          </button>
        </div>
      </div>
    </footer>
  );
}
