import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchSharedPlan } from '../api/events';
import { downloadCalendarFile } from '../components/AddToCalendar';
import { DayGroup } from '../components/DayGroup';
import { dayKey } from '../utils/dates';

// A plan list someone shared. Anyone with the link can view it, save events, or add them all to a calendar.
export function SharedPlanPage() {
  const { shareId } = useParams();
  const [plan, setPlan] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let cancelled = false;
    fetchSharedPlan(shareId)
      .then((result) => {
        if (cancelled) return;
        setPlan(result);
        setStatus(result ? 'ready' : 'missing');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [shareId]);

  const days = useMemo(() => {
    const byDay = new Map();
    (plan?.events ?? []).forEach((event) => {
      const key = dayKey(event.startsAt);
      byDay.set(key, [...(byDay.get(key) ?? []), event]);
    });
    return [...byDay.entries()];
  }, [plan]);

  if (status !== 'ready') {
    return (
      <main className="page narrow">
        <p>
          {status === 'loading' && 'Loading shared plans...'}
          {status === 'missing' && 'This shared list was not found.'}
          {status === 'error' && 'Could not load this list. Try again in a moment.'}
        </p>
        <Link to="/">Find events on Discover</Link>
      </main>
    );
  }

  return (
    <main className="page narrow">
      <div className="plans-header">
        <div>
          <h1>{plan.title}</h1>
          <p className="reminders-note">
            Shared from Seattle Scout · {plan.events.length} {plan.events.length === 1 ? 'event' : 'events'}
          </p>
        </div>
        <button
          type="button"
          className="button"
          onClick={() => downloadCalendarFile(plan.events, 'seattle-scout-shared-plans.ics', plan.title)}
        >
          Add all to calendar (.ics)
        </button>
      </div>
      {days.map(([day, events]) => (
        <DayGroup key={day} day={day} events={events} />
      ))}
    </main>
  );
}
