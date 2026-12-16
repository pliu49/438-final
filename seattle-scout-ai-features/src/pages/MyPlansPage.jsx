import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { downloadCalendarFile } from '../components/AddToCalendar';
import { CalendarView } from '../components/CalendarView';
import { DayGroup } from '../components/DayGroup';
import { ReminderSettings } from '../components/ReminderSettings';
import { useUserData } from '../context/UserDataContext';
import { dayKey } from '../utils/dates';

const VIEW_KEY = 'scout.plansView';

export function MyPlansPage() {
  const { planList, canSave } = useUserData();
  const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) ?? 'list');

  const changeView = (next) => {
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
  };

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
      <div className="plans-header">
        <h1>My Plans</h1>
        <div className="plans-actions">
          <div className="view-toggle plans-view-toggle" role="group" aria-label="Plans view">
            {['list', 'calendar'].map((option) => (
              <button
                key={option}
                type="button"
                className={view === option ? 'active' : ''}
                aria-pressed={view === option}
                onClick={() => changeView(option)}
              >
                {option === 'list' ? 'List' : 'Calendar'}
              </button>
            ))}
          </div>
          {planList.length > 0 && (
            <button
              type="button"
              className="button"
              onClick={() => downloadCalendarFile(planList, 'seattle-scout-plans.ics', 'Seattle Scout plans')}
            >
              Download all (.ics)
            </button>
          )}
        </div>
      </div>

      <ReminderSettings />

      {planList.length === 0 && (
        <p className="empty">
          Nothing saved yet. Find something on <Link to="/">Discover</Link> and tap Save.
        </p>
      )}
      {planList.length > 0 && view === 'calendar' && <CalendarView events={planList} />}
      {planList.length > 0 && view === 'list' && days.map(([day, events]) => <DayGroup key={day} day={day} events={events} />)}
    </main>
  );
}
