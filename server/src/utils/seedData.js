// Strictly provisional room category concepts for layout demonstration.
// No real pricing, room counts, square footage, or unverified amenities are invented.
export const PROVISIONAL_ROOMS = [
  {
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
    gallery: [
      '/images/grand-suite.jpg',
      '/images/gallery-corridor.jpg',
      '/images/lobby-reception.jpg',
    ],
    amenities: [], // Empty until verified by owner — zero invented facilities
    details: [
      'Category details pending owner confirmation',
      'Nightly tariff pending owner confirmation',
      'Check-in / check-out timings pending confirmation',
      'Inclusions and room facilities pending confirmation',
    ],
    availabilityStatus: 'available',
    isProvisional: true,
    active: true,
    sortOrder: 1,
  },
  {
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
    gallery: [
      '/images/deluxe-room.jpg',
      '/images/gallery-corridor.jpg',
      '/images/hero-twilight.jpg',
    ],
    amenities: [],
    details: [
      'Category details pending owner confirmation',
      'Nightly tariff pending owner confirmation',
      'Occupancy policy pending confirmation',
      'Verified photographs pending owner approval',
    ],
    availabilityStatus: 'available',
    isProvisional: true,
    active: true,
    sortOrder: 2,
  },
  {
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
    gallery: [
      '/images/twin-room.jpg',
      '/images/lobby-reception.jpg',
      '/images/gallery-corridor.jpg',
    ],
    amenities: [],
    details: [
      'Category details pending owner confirmation',
      'Nightly tariff pending owner confirmation',
      'Accessibility notes pending confirmation',
      'Cancellation terms pending confirmation',
    ],
    availabilityStatus: 'available',
    isProvisional: true,
    active: true,
    sortOrder: 3,
  },
];
