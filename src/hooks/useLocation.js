import { useEffect, useMemo, useState } from 'react';
import { SEATTLE_CENTER } from '../api/events';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import { haversineMiles } from '../utils/distance';
import { useUserData } from '../context/UserDataContext';

// Scout covers the Seattle area, so a device far from Seattle falls back to the profile or city center.
const MAX_MILES_FROM_SEATTLE = 60;

// Where to search from: the device location, else the profile's home neighborhood, else downtown Seattle.
export function useLocation() {
  const { profile } = useUserData();
  const [device, setDevice] = useState(null);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => setDevice({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => {}, // denied or unavailable: keep the fallbacks
      { timeout: 8000 },
    );
  }, []);

  return useMemo(() => {
    if (device && haversineMiles(device, SEATTLE_CENTER) <= MAX_MILES_FROM_SEATTLE) {
      return { ...device, source: 'device' };
    }
    const home = NEIGHBORHOODS.find((place) => place.name === profile.neighborhood);
    if (home) return { lat: home.lat, lng: home.lng, source: 'profile' };
    return { ...SEATTLE_CENTER, source: 'default' };
  }, [device, profile.neighborhood]);
}
