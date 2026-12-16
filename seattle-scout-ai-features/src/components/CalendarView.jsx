import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { dayKey, formatTime } from '../utils/dates';
import { DayGroup } from './DayGroup';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const CHIPS_PER_DAY = 2;

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const firstOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);

// The weeks shown for a month: Sunday on or before the 1st, through the Saturday on or after the last day.
function monthGrid(month) {
  const start = new Date(month.getFullYear(), month.getMonth(), 1 - month.getDay());
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const end = new Date(last.getFullYear(), last.getMonth(), last.getDate() + (6 - last.getDay()));
  const days = [];
  for (let d = new Date(start); d <= end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    days.push(d);
  }
  return days;
}

// Month calendar of saved events. Click a day to list its events under the grid.
export function CalendarView({ events }) {
  const todayKey = keyOf(new Date());
  // Open on the month of the next upcoming plan, or this month.
  const [month, setMonth] = useState(() => {
    const next = events.find((event) => dayKey(event.startsAt) >= todayKey);
    return firstOfMonth(next ? new Date(`${dayKey(next.startsAt)}T00:00:00`) : new Date());
  });
  const [selected, setSelected] = useState(null);

  const byDay = useMemo(() => {
    const map = new Map();
    events.forEach((event) => {
      const key = dayKey(event.startsAt);
      map.set(key, [...(map.get(key) ?? []), event]);
    });
    return map;
  }, [events]);

  const days = monthGrid(month);
  const monthLabel = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const shift = (n) => {
    setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
    setSelected(null);
  };
  const selectedEvents = selected ? byDay.get(selected) ?? [] : [];

  return (
    <section className="calendar" aria-label="Calendar of saved events">
      <div className="calendar-header">
        <h2 aria-live="polite">{monthLabel}</h2>
        <div className="calendar-nav">
          <button type="button" className="button" onClick={() => shift(-1)} aria-label="Previous month">
            &larr;
          </button>
          <button
            type="button"
            className="button"
            onClick={() => {
              setMonth(firstOfMonth(new Date()));
              setSelected(todayKey);
            }}
          >
            Today
          </button>
          <button type="button" className="button" onClick={() => shift(1)} aria-label="Next month">
            &rarr;
          </button>
        </div>
      </div>

      <div className="calendar-grid" role="grid">
        {WEEKDAYS.map((name) => (
          <div key={name} className="calendar-weekday" role="columnheader">
            {name}
          </div>
        ))}
        {days.map((date) => {
          const key = keyOf(date);
          const dayEvents = byDay.get(key) ?? [];
          const classes = [
            'calendar-day',
            date.getMonth() !== month.getMonth() && 'outside',
            key === todayKey && 'today',
            key === selected && 'selected',
            dayEvents.length > 0 && 'has-events',
          ]
            .filter(Boolean)
            .join(' ');
          const label = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
          return (
            <div key={key} className={classes} role="gridcell">
              <button
                type="button"
                className="calendar-day-button"
                onClick={() => setSelected(key === selected ? null : key)}
                aria-pressed={key === selected}
                aria-label={`${label}, ${dayEvents.length} ${dayEvents.length === 1 ? 'plan' : 'plans'}`}
              >
                <span className="calendar-date">{date.getDate()}</span>
                {dayEvents.length > 0 && <span className="calendar-dot" aria-hidden="true" />}
              </button>
              <ul className="calendar-chips">
                {dayEvents.slice(0, CHIPS_PER_DAY).map((event) => (
                  <li key={event.id}>
                    <Link to={`/events/${event.id}`} className="calendar-chip" title={event.title}>
                      {!event.allDay && <span className="calendar-chip-time">{formatTime(event.startsAt)}</span>}
                      {event.title}
                    </Link>
                  </li>
                ))}
                {dayEvents.length > CHIPS_PER_DAY && (
                  <li className="calendar-more">+{dayEvents.length - CHIPS_PER_DAY} more</li>
                )}
              </ul>
            </div>
          );
        })}
      </div>

      {selected &&
        (selectedEvents.length > 0 ? (
          <DayGroup day={selected} events={selectedEvents} />
        ) : (
          <p className="empty">No plans on this day.</p>
        ))}
    </section>
  );
}
