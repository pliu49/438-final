import { formatDayHeading } from '../utils/dates';
import { EventCard } from './EventCard';

// One day's heading and the saved events on it, used on the My Plans page.
export function DayGroup({ day, events }) {
  return (
    <section className="day-group">
      <h2>{formatDayHeading(day)}</h2>
      <ul className="event-list">
        {events.map((event) => (
          <li key={event.id}>
            <EventCard event={event} />
          </li>
        ))}
      </ul>
    </section>
  );
}
