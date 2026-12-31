import { useEffect, useState } from 'react';
import { Menu, X, Lock } from 'lucide-react';
import { HOTEL_INFO } from '../../data/hotelData';
import { BrandMark } from './BrandMark';
import { setSectionTitle } from '../../utils/analytics';

interface NavbarProps {
  onOpenAdmin: () => void;
}

const SECTION_TITLES: Record<string, string> = {
  home: '',
  about: 'About — Hotel in Mangalam, Tirupati',
  rooms: 'Rooms & Suites in Tirupati',
  'room-3d': '3D Room Showcase',
  booking: 'Check Availability & Booking Request',
  gallery: 'Concept Photo Gallery',
  location: 'Location — Mangalam, Tirupati 517501',
  contact: 'Contact & Enquiries',
};

const NAV_LINKS = [
  { id: 'about', label: 'About', href: '#about' },
  { id: 'rooms', label: 'Rooms', href: '#rooms' },
  { id: 'room-3d', label: '3D Suite', href: '#room-3d' },
  { id: 'gallery', label: 'Gallery', href: '#gallery' },
  { id: 'location', label: 'Location', href: '#location' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export function Navbar({ onOpenAdmin }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const ids = ['home', ...NAV_LINKS.map((l) => l.id), 'booking'];
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) {
          const secId = visible.target.id;
          setActiveId(secId === 'home' ? '' : secId);
          setSectionTitle(SECTION_TITLES[secId]);
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0.1, 0.4] }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled || menuOpen
          ? 'bg-[#121110]/92 backdrop-blur-md border-b border-[#C9A96E]/18 py-3'
          : 'bg-gradient-to-b from-[#121110]/82 via-[#121110]/32 to-transparent py-5'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
        <a
          href="#home"
          id="nav-brand-logo"
          className="group flex items-center gap-3 leading-none focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A96E]"
        >
          <BrandMark className="h-9 w-9 transition-transform duration-500 group-hover:scale-105" />
          <span className="flex flex-col">
            <span className="font-display text-lg sm:text-xl tracking-[0.22em] text-[#F3EDE2] transition-colors group-hover:text-[#E2C997]">
              {HOTEL_INFO.shortName}
            </span>
            <span className="mt-1 text-[9px] uppercase tracking-[0.34em] text-[#C9A96E]/90">
              Hotel · Tirupati
            </span>
          </span>
        </a>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <a
                key={link.href}
                href={link.href}
                data-active={isActive ? 'true' : 'false'}
                className={`nav-link-luxury text-[11px] uppercase tracking-[0.22em] transition-colors ${
                  isActive ? 'text-[#E2C997]' : 'text-[#DFD6C7]/85 hover:text-[#E2C997]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            id="nav-admin-btn"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[11px] uppercase tracking-[0.2em] text-[#A49A8C] transition-colors hover:text-[#E2C997] cursor-pointer"
            title="Admin Portal"
          >
            <Lock className="h-3.5 w-3.5" />
            Admin
          </button>
          <a
            href="#booking"
            id="nav-book-btn"
            className="border border-[#C9A96E] bg-[#C9A96E]/10 px-5 py-2.5 text-[11px] uppercase tracking-[0.22em] text-[#F3EDE2] transition-all duration-300 hover:bg-[#C9A96E] hover:text-[#121110]"
          >
            Check Availability
          </a>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          id="nav-mobile-toggle"
          onClick={() => setMenuOpen((o) => !o)}
          className="inline-flex h-11 w-11 items-center justify-center border border-[#C9A96E]/35 text-[#F3EDE2] transition-colors hover:border-[#C9A96E] lg:hidden cursor-pointer"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile slide-down drawer */}
      {menuOpen && (
        <div className="border-t border-[#C9A96E]/18 bg-[#121110]/98 px-6 py-6 backdrop-blur-md lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="border-b border-[#F3EDE2]/8 py-3.5 text-sm uppercase tracking-[0.22em] text-[#DFD6C7] transition-colors hover:text-[#C9A96E]"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-6 flex flex-col gap-3">
            <a
              href="#booking"
              onClick={() => setMenuOpen(false)}
              className="w-full bg-[#C9A96E] py-3.5 text-center text-xs font-medium uppercase tracking-[0.22em] text-[#121110]"
            >
              Check Availability
            </a>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenAdmin();
              }}
              className="inline-flex w-full items-center justify-center gap-2 border border-[#F3EDE2]/20 py-3 text-xs uppercase tracking-[0.2em] text-[#DFD6C7] cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              Admin Portal
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
