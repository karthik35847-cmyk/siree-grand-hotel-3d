import { useEffect, useState } from 'react';
import { Menu, X, Lock } from 'lucide-react';
import { HOTEL_INFO } from '../../data/hotelData';

interface NavbarProps {
  onOpenAdmin: () => void;
}

const NAV_LINKS = [
  { label: 'About', href: '#about' },
  { label: 'Rooms', href: '#rooms' },
  { label: '3D Suite', href: '#room-3d' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Location', href: '#location' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar({ onOpenAdmin }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled || menuOpen
          ? 'bg-[#121110]/90 backdrop-blur-md border-b border-[#C9A96E]/15 py-3.5'
          : 'bg-gradient-to-b from-[#121110]/75 to-transparent py-6'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
        <a
          href="#home"
          id="nav-brand-logo"
          className="group flex flex-col leading-none focus:outline-none"
        >
          <span className="font-display text-xl sm:text-2xl tracking-[0.22em] text-[#F3EDE2] transition-colors group-hover:text-[#E2C997]">
            {HOTEL_INFO.shortName}
          </span>
          <span className="mt-1 text-[9px] uppercase tracking-[0.34em] text-[#C9A96E]/90">
            Hotel · Tirupati
          </span>
        </a>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-xs uppercase tracking-[0.22em] text-[#DFD6C7]/85 transition-colors hover:text-[#C9A96E]"
            >
              {link.label}
            </a>
          ))}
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
          className="inline-flex h-11 w-11 items-center justify-center border border-[#C9A96E]/30 text-[#F3EDE2] lg:hidden"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile slide-down drawer */}
      {menuOpen && (
        <div className="border-t border-[#C9A96E]/15 bg-[#121110] px-6 py-6 lg:hidden">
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
              className="inline-flex w-full items-center justify-center gap-2 border border-[#F3EDE2]/20 py-3 text-xs uppercase tracking-[0.2em] text-[#DFD6C7]"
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
