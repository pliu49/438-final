import { useEffect } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { formatDay, formatTime } from '../utils/dates';

// MapContainer only reads its center once, so move the view when the search location changes.
function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng]);
  }, [map, center.lat, center.lng]);
  return null;
}

export function EventMap({ events, center }) {
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={11} scrollWheelZoom className="event-map">
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Recenter center={center} />
      <CircleMarker
        center={[center.lat, center.lng]}
        radius={7}
        pathOptions={{ color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 1 }}
      >
        <Popup>Searching from here</Popup>
      </CircleMarker>
      {events.map((event) => (
        <CircleMarker
          key={event.id}
          center={[event.lat, event.lng]}
          radius={9}
          pathOptions={{ color: '#9a3412', fillColor: '#f97316', fillOpacity: 0.85 }}
        >
          <Popup>
            <Link to={`/events/${event.id}`}>{event.title}</Link>
            <br />
            {formatDay(event.startsAt)} · {event.allDay ? 'All day' : formatTime(event.startsAt)}
            <br />
            {event.venueName}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
