import { EventCard } from './EventCard';

export function EventList({ events }) {
  if (events.length === 0) {
    return <p className="empty">No events match these filters. Try a wider distance or date range.</p>;
  }
  return (
    <ul className="event-list">
      {events.map((event) => (
        <li key={event.id}>
          <EventCard event={event} />
        </li>
      ))}
    </ul>
  );
}
