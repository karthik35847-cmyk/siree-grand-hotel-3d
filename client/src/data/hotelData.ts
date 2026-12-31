import type { GalleryItem, HotelRoom } from '../types';

export const HOTEL_INFO = {
  name: 'Siree Grand Hotel',
  shortName: 'SIREE GRAND',
  category: 'Hotel / Rooms',
  area: 'Mangalam, Tirupati',
  state: 'Andhra Pradesh, India',
  pinCode: '517501',
  fullAreaLabel: 'Mangalam, Tirupati, Andhra Pradesh, India – 517501',
  streetAddressPlaceholder: 'Exact street address pending owner confirmation',
  phonePlaceholder: 'Official phone number pending owner confirmation',
  emailPlaceholder: 'Official email address pending owner confirmation',
  mapLinkSupplied: false,
  mapsSearchUrl:
    'https://www.google.com/maps/search/?api=1&query=Mangalam%2C+Tirupati%2C+Andhra+Pradesh+517501%2C+India',
  mapsEmbedUrl:
    'https://www.google.com/maps?q=Mangalam,+Tirupati,+Andhra+Pradesh+517501,+India&output=embed',
  provisionalNote:
    'Provisional Concept Preview — listing details, room prices, facilities, phone, email, ratings, and live availability await independent owner verification.',
};

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'ext-twilight',
    title: 'Twilight Architectural Facade',
    category: 'Exterior',
    image: '/images/hero-twilight.jpg',
    caption: 'Architectural concept visualization — awaiting owner-approved photography.',
  },
  {
    id: 'rec-lobby',
    title: 'Arrival Lobby & Reception Concept',
    category: 'Reception',
    image: '/images/lobby-reception.jpg',
    caption: 'Conceptual reception atmosphere in deep charcoal stone, walnut, and champagne gold.',
  },
  {
    id: 'bed-suite',
    title: 'Signature Suite Interior Concept',
    category: 'Bedrooms',
    image: '/images/grand-suite.jpg',
    caption: 'Illustrative suite interior styling pending owner verification.',
  },
  {
    id: 'bed-deluxe',
    title: 'Deluxe King Bedroom Concept',
    category: 'Bedrooms',
    image: '/images/deluxe-room.jpg',
    caption: 'Conceptual warm ivory and dark timber bedroom layout.',
  },
  {
    id: 'bed-twin',
    title: 'Executive Twin Bedroom Concept',
    category: 'Bedrooms',
    image: '/images/twin-room.jpg',
    caption: 'Conceptual twin-bed room presentation awaiting confirmed room photos.',
  },
  {
    id: 'spa-corridor',
    title: 'Evening Gallery Corridor Concept',
    category: 'Spaces',
    image: '/images/gallery-corridor.jpg',
    caption: 'Ambient architectural hallway concept with soft alabaster wall lighting.',
  },
];

// Used strictly as read-only display fallback if the Express API server is not started yet.
export const FALLBACK_ROOMS: HotelRoom[] = [
  {
    id: 'preview-suite',
    slug: 'signature-suite-concept',
    name: 'Signature Suite (Concept)',
    category: 'Suite Category · Pending Confirmation',
    shortDescription:
      'Placeholder suite layout prepared for Siree Grand Hotel. Actual room specifications and amenities await owner confirmation.',
    description:
      'This sample suite entry demonstrates the gallery, detail drawer, and booking availability workflow. Final dimensions, bedding configurations, views, inclusions, and nightly tariffs will be published strictly after owner verification.',
    maxGuests: 3,
    totalUnits: 1,
    pricePerNight: null,
    currency: 'INR',
    bedLabel: 'Bed configuration pending confirmation',
    areaLabel: 'Floor area pending confirmation',
    imageUrl: '/images/grand-suite.jpg',
    gallery: ['/images/grand-suite.jpg', '/images/gallery-corridor.jpg', '/images/lobby-reception.jpg'],
    details: [
      'Category details pending owner confirmation',
      'Nightly tariff pending owner confirmation',
      'Check-in / check-out timings pending confirmation',
      'Inclusions and room facilities pending confirmation',
    ],
    isProvisional: true,
    active: true,
    sortOrder: 1,
  },
  {
    id: 'preview-king',
    slug: 'deluxe-king-concept',
    name: 'Deluxe King Room (Concept)',
    category: 'King Room Category · Pending Confirmation',
    shortDescription:
      'Placeholder king room entry showcasing the warm ivory, charcoal, and champagne-gold presentation awaiting verified photography.',
    description:
      'Prepared as a provisional room showcase while Siree Grand Hotel verifies its final room inventory. Once confirmed by the property owner, verified descriptions, photographs, policies, and rates can be updated from the Admin Dashboard.',
    maxGuests: 2,
    totalUnits: 2,
    pricePerNight: null,
    currency: 'INR',
    bedLabel: 'Bed configuration pending confirmation',
    areaLabel: 'Floor area pending confirmation',
    imageUrl: '/images/deluxe-room.jpg',
    gallery: ['/images/deluxe-room.jpg', '/images/gallery-corridor.jpg', '/images/hero-twilight.jpg'],
    details: [
      'Category details pending owner confirmation',
      'Nightly tariff pending owner confirmation',
      'Occupancy policy pending confirmation',
      'Verified photographs pending owner approval',
    ],
    isProvisional: true,
    active: true,
    sortOrder: 2,
  },
  {
    id: 'preview-twin',
    slug: 'executive-twin-concept',
    name: 'Executive Twin Room (Concept)',
    category: 'Twin Room Category · Pending Confirmation',
    shortDescription:
      'Placeholder twin-bed layout ready for verified details, rates, and live availability management via the protected dashboard.',
    description:
      'An illustrative twin accommodation entry designed for testing guest capacity filters, date-range availability checks, and double-booking prevention. Replace this concept record inside the Admin Dashboard once owner verification is complete.',
    maxGuests: 2,
    totalUnits: 1,
    pricePerNight: null,
    currency: 'INR',
    bedLabel: 'Bed configuration pending confirmation',
    areaLabel: 'Floor area pending confirmation',
    imageUrl: '/images/twin-room.jpg',
    gallery: ['/images/twin-room.jpg', '/images/lobby-reception.jpg', '/images/gallery-corridor.jpg'],
    details: [
      'Category details pending owner confirmation',
      'Nightly tariff pending owner confirmation',
      'Accessibility notes pending confirmation',
      'Cancellation terms pending confirmation',
    ],
    isProvisional: true,
    active: true,
    sortOrder: 3,
  },
];
