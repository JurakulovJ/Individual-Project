import { useEffect, useState } from 'react';

const STORAGE_KEY = 'recentlyViewedHotels';
const MAX_STORED = 10;

function readStored() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Remembers the hotels the user opens (in localStorage) and returns the other recently
 * viewed hotels, newest first, excluding the one currently shown.
 */
export default function useRecentlyViewedHotels(hotel, searchParams, limit = 3) {
  const [recent, setRecent] = useState([]);
  const checkIn = searchParams?.checkIn;
  const checkOut = searchParams?.checkOut;

  useEffect(() => {
    if (!hotel?.id) return;
    const entry = {
      id: hotel.id,
      name: hotel.name,
      stars: hotel.stars || 0,
      image: hotel.images?.[0] || null,
      dates: checkIn && checkOut ? `${checkIn} — ${checkOut}` : '',
    };
    const others = readStored().filter((h) => h.id !== hotel.id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([entry, ...others].slice(0, MAX_STORED)));
    } catch {
      // Storage full or disabled: the list just won't persist
    }
    setRecent(others.slice(0, limit));
  }, [hotel?.id, hotel?.name, hotel?.stars, hotel?.images, checkIn, checkOut, limit]);

  return recent;
}
