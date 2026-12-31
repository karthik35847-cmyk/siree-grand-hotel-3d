import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HeroSection } from './components/sections/HeroSection';
import { AboutSection } from './components/sections/AboutSection';
import { RoomsSection } from './components/sections/RoomsSection';
import { Room3DSection } from './components/sections/Room3DSection';
import { BookingSection } from './components/sections/BookingSection';
import { GallerySection } from './components/sections/GallerySection';
import { LocationSection } from './components/sections/LocationSection';
import { ContactSection } from './components/sections/ContactSection';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { FALLBACK_ROOMS } from './data/hotelData';
import { api } from './services/api';
import type { HotelRoom } from './types';

export function App() {
  const [rooms, setRooms] = useState<HotelRoom[]>(FALLBACK_ROOMS);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [adminOpen, setAdminOpen] = useState(false);

  const loadRooms = useCallback(async () => {
    try {
      const { rooms: serverRooms } = await api.getRooms();
      if (serverRooms.length > 0) {
        setRooms(serverRooms);
      }
    } catch {
      // Keep clean provisional fallback rooms if the API is temporarily offline
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  const handleSelectRoomForBooking = (roomId: string) => {
    setSelectedRoomId(roomId);
    const el = document.getElementById('booking');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#121110] text-[#F3EDE2]">
      <Navbar onOpenAdmin={() => setAdminOpen(true)} />

      <main>
        <HeroSection />
        <AboutSection />
        <RoomsSection
          rooms={rooms}
          onSelectRoomForBooking={handleSelectRoomForBooking}
        />
        <Room3DSection />
        <BookingSection rooms={rooms} preselectedRoomId={selectedRoomId} />
        <GallerySection />
        <LocationSection />
        <ContactSection />
      </main>

      <Footer onOpenAdmin={() => setAdminOpen(true)} />

      <AdminDashboard
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        onRoomsChanged={loadRooms}
      />
    </div>
  );
}

export default App;
