import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DayGroup } from '../components/DayGroup';
import { useUserData } from '../context/UserDataContext';
import { dayKey } from '../utils/dates';

export function MyPlansPage() {
  const { planList, canSave } = useUserData();

  // planList is already sorted by start time, so each day's events stay in order.
  const days = useMemo(() => {
    const byDay = new Map();
    planList.forEach((event) => {
      const key = dayKey(event.startsAt);
      byDay.set(key, [...(byDay.get(key) ?? []), event]);
    });
    return [...byDay.entries()];
  }, [planList]);

  if (!canSave) {
    return (
      <main className="page narrow">
        <h1>My Plans</h1>
        <p>
          <Link to="/signin">Sign in</Link> to save events and see them here.
        </p>
      </main>
    );
  }

  return (
    <main className="page narrow">
      <h1>My Plans</h1>
      {days.length === 0 ? (
        <p className="empty">
          Nothing saved yet. Find something on <Link to="/">Discover</Link> and tap Save.
        </p>
      ) : (
        days.map(([day, events]) => <DayGroup key={day} day={day} events={events} />)
      )}
    </main>
  );
}
