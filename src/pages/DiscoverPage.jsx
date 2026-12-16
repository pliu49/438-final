import { useEffect, useMemo, useState } from 'react';
import { fetchEvents } from '../api/events';
import { EventList } from '../components/EventList';
import { EventMap } from '../components/EventMap';
import { FilterBar } from '../components/FilterBar';
import { ViewToggle } from '../components/ViewToggle';
import { useUserData } from '../context/UserDataContext';
import { useLocation } from '../hooks/useLocation';
import { matchesDateFilter } from '../utils/dates';
import { haversineMiles } from '../utils/distance';

const DEFAULT_FILTERS = { date: 'any', category: 'all', price: 'any', distance: '25' };

export function DiscoverPage() {
  const location = useLocation();
  const { profile } = useUserData();
  const [filters, setFilters] = useState({ ...DEFAULT_FILTERS, distance: String(profile.radiusMiles) });
  const [view, setView] = useState('list');
  const [result, setResult] = useState({ events: [], isSample: false });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  // The profile can load after this page does, so follow its default search radius.
  useEffect(() => {
    setFilters((previous) => ({ ...previous, distance: String(profile.radiusMiles) }));
  }, [profile.radiusMiles]);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    fetchEvents({ lat: location.lat, lng: location.lng })
      .then((next) => {
        if (cancelled) return;
        setResult(next);
        setStatus('ready');
      })
      .catch((problem) => {
        if (cancelled) return;
        setError(problem.message);
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [location.lat, location.lng]);

  // Filtering happens here in the browser, so changing a filter never needs a new request.
  const visibleEvents = useMemo(() => {
    const maxMiles = Number(filters.distance);
    const maxPrice = filters.price === 'any' ? Infinity : Number(filters.price);
    return result.events
      .map((event) => ({ ...event, distanceMiles: haversineMiles(location, event) }))
      .filter((event) => event.distanceMiles <= maxMiles)
      .filter((event) => matchesDateFilter(event.startsAt, filters.date))
      .filter((event) => filters.category === 'all' || event.category === filters.category)
      .filter((event) => maxPrice === Infinity || (event.price != null && event.price <= maxPrice))
      .sort((a, b) => a.distanceMiles - b.distanceMiles);
  }, [result.events, filters, location]);

  return (
    <main className="discover" data-view={view}>
      <div className="discover-controls">
        <FilterBar filters={filters} onChange={setFilters} />
        <ViewToggle view={view} onChange={setView} />
      </div>

      {result.isSample && (
        <p className="banner">
          Showing sample events. Run <code>npm run crawl</code> to load real events from the UW and library
          calendars.
        </p>
      )}
      {status === 'error' && <p className="banner banner-error">{error}</p>}

      <section className="discover-list" aria-label="Events">
        <p className="result-count">
          {status === 'loading'
            ? 'Loading events...'
            : `${visibleEvents.length} events within ${filters.distance} miles`}
        </p>
        {status !== 'loading' && <EventList events={visibleEvents} />}
      </section>

      <section className="discover-map" aria-label="Map">
        <EventMap events={visibleEvents} center={location} />
      </section>
    </main>
  );
}
