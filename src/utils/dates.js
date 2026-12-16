const pad = (n) => String(n).padStart(2, '0');

// "2026-12-12T19:30:00" in the local time zone, the shape every event's startsAt uses.
export const toLocalIso = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
  `T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;

export const dayKey = (iso) => iso.slice(0, 10);

export const formatDay = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

export const formatDayHeading = (key) =>
  new Date(`${key}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export const formatPrice = (price) => {
  if (price == null) return 'Price not listed';
  return price === 0 ? 'Free' : `From $${Math.round(price)}`;
};

const daysFromToday = (iso, now) => {
  const start = new Date(iso);
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((startDay - today) / 86400000);
};

export function matchesDateFilter(iso, filter, now = new Date()) {
  if (filter === 'any') return true;
  const days = daysFromToday(iso, now);
  if (filter === 'today') return days === 0;
  if (filter === 'week') return days >= 0 && days < 7;
  if (filter === 'weekend') {
    const weekday = new Date(iso).getDay();
    return days >= 0 && days < 7 && (weekday === 5 || weekday === 6 || weekday === 0);
  }
  return true;
}
