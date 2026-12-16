import { formatDay, formatTime } from './dates.js';

// Where shared links point. Set VITE_PUBLIC_URL to the deployed site's address so links work for
// other people; during development they point at this computer.
export function publicBaseUrl() {
  const configured = import.meta.env?.VITE_PUBLIC_URL;
  return (configured || window.location.origin).replace(/\/$/, '');
}

// Links go through /share/... so social sites get a preview card for the event (see server/sharePreview.js).
export const eventShareUrl = (event) => `${publicBaseUrl()}/share/events/${encodeURIComponent(event.id)}`;
export const planShareUrl = (shareId) => `${publicBaseUrl()}/share/plans/${encodeURIComponent(shareId)}`;

export function eventShareText(event) {
  const when = `${formatDay(event.startsAt)}${event.allDay ? '' : `, ${formatTime(event.startsAt)}`}`;
  return `${event.title}, ${when} at ${event.venueName}. Found on Seattle Scout`;
}

// Each site's own "share" page, filled in. The person still reviews and posts it themselves.
export function shareTargets({ url, text, title }) {
  const q = (params) => new URLSearchParams(params).toString();
  return [
    { id: 'x', label: 'X', href: `https://x.com/intent/tweet?${q({ text, url })}` },
    { id: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?${q({ u: url })}` },
    // LinkedIn only accepts a URL; it reads the title and description from the link preview.
    { id: 'linkedin', label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?${q({ url })}` },
    { id: 'reddit', label: 'Reddit', href: `https://www.reddit.com/submit?${q({ url, title })}` },
    { id: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?${q({ text: `${text} ${url}` })}` },
    {
      id: 'email',
      label: 'Email',
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`,
    },
  ];
}
