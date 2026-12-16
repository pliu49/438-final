import { Link } from 'react-router-dom';
import { formatDay, formatPrice, formatTime } from '../utils/dates';
import { SaveButton } from './SaveButton';

export function EventCard({ event }) {
  return (
    <article className="event-card">
      <div className="event-card-body">
        <span className="chip">{event.category}</span>
        <h3 className="event-card-title">
          <Link to={`/events/${event.id}`}>{event.title}</Link>
        </h3>
        <p className="event-card-meta">
          {formatDay(event.startsAt)} · {event.allDay ? 'All day' : formatTime(event.startsAt)}
        </p>
        <p className="event-card-meta">
          {event.venueName}
          {event.city ? `, ${event.city}` : ''}
        </p>
        <p className="event-card-meta">
          {event.distanceMiles != null && `${event.distanceMiles.toFixed(1)} mi · `}
          {formatPrice(event.price)}
        </p>
      </div>
      <SaveButton event={event} />
    </article>
  );
}
