import { Link } from 'react-router-dom';
import { formatDay, formatPrice, formatTime } from '../utils/dates';
import { eventShareText, eventShareUrl } from '../utils/shareLinks';
import { SaveButton } from './SaveButton';
import { ShareButton } from './ShareButton';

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
      <div className="event-card-actions">
        <SaveButton event={event} />
        <ShareButton compact title={event.title} text={eventShareText(event)} url={eventShareUrl(event)} />
      </div>
    </article>
  );
}
