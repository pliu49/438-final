import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchEventById } from '../api/events';
import { AddToCalendar } from '../components/AddToCalendar';
import { SaveButton } from '../components/SaveButton';
import { ShareButton } from '../components/ShareButton';
import { eventShareText, eventShareUrl } from '../utils/shareLinks';
import { useUserData } from '../context/UserDataContext';
import { formatDay, formatPrice, formatTime } from '../utils/dates';

export function EventDetailPage() {
  const { eventId } = useParams();
  const { plans } = useUserData();
  const [fetched, setFetched] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    fetchEventById(eventId)
      .then((event) => {
        if (cancelled) return;
        setFetched(event);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  // A saved copy still opens if the API can't be reached.
  const event = fetched ?? plans[eventId] ?? null;

  if (!event) {
    return (
      <main className="page narrow">
        <p>
          {status === 'loading' && 'Loading event...'}
          {status === 'error' && 'Could not load this event. Try again in a moment.'}
          {status === 'ready' && 'This event was not found.'}
        </p>
        <Link to="/">Back to Discover</Link>
      </main>
    );
  }

  return (
    <main className="page narrow">
      <Link to="/">&larr; Back to Discover</Link>
      <article className="detail">
        {event.image && <img className="detail-image" src={event.image} alt="" />}
        <span className="chip">{event.category}</span>
        <h1>{event.title}</h1>
        <p>
          {formatDay(event.startsAt)} · {event.allDay ? 'All day' : formatTime(event.startsAt)}
        </p>
        <p>
          {event.venueName}
          {event.city ? `, ${event.city}` : ''}
        </p>
        <p>{formatPrice(event.price)}</p>
        {event.description && <p className="detail-description">{event.description}</p>}
        {event.sourceName && <p className="detail-source">From the {event.sourceName}</p>}
        {event.performers.length > 0 && <p>Featuring {event.performers.join(', ')}</p>}
        <div className="detail-actions">
          <SaveButton event={event} />
          <ShareButton title={event.title} text={eventShareText(event)} url={eventShareUrl(event)} />
          {event.url && (
            <a className="button button-primary" href={event.url} target="_blank" rel="noreferrer">
              {event.source === 'sample' || event.price ? 'Get tickets' : 'Event page'}
            </a>
          )}
        </div>
        <AddToCalendar event={event} />
      </article>
    </main>
  );
}
