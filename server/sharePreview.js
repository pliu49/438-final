import { formatDay, formatTime } from '../src/utils/dates.js';

// Social sites build a link's preview card from Open Graph tags in the page's HTML, and their
// crawlers don't run JavaScript, so the React app can't provide them. These small pages carry the
// tags for one event or one shared plan list and send people straight on to the app.

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const baseUrl = (req) => (process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');

function previewPage({ title, description, shareUrl, appPath }) {
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  const target = escapeHtml(appPath);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${t}</title>
<meta name="description" content="${d}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Seattle Scout">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${escapeHtml(shareUrl)}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta http-equiv="refresh" content="0; url=${target}">
</head>
<body>
<p><a href="${target}">Open ${t} on Seattle Scout</a></p>
<script>location.replace(${JSON.stringify(appPath)});</script>
</body>
</html>`;
}

const whenOf = (event) => `${formatDay(event.startsAt)}${event.allDay ? '' : `, ${formatTime(event.startsAt)}`}`;

export function registerSharePreviews(app, { findEvent, getSharedPlan }) {
  // GET /share/events/:id — preview tags for one event, then the event page.
  app.get('/share/events/:id', async (req, res) => {
    const event = await findEvent(req.params.id).catch(() => null);
    const appPath = `/events/${encodeURIComponent(req.params.id)}`;
    const shareUrl = `${baseUrl(req)}/share/events/${encodeURIComponent(req.params.id)}`;
    if (!event) {
      res.status(404).type('html').send(previewPage({ title: 'Seattle Scout', description: 'This event is no longer listed.', shareUrl, appPath: '/' }));
      return;
    }
    const description = [whenOf(event), [event.venueName, event.city].filter(Boolean).join(', '), event.description]
      .filter(Boolean)
      .join(' · ')
      .slice(0, 300);
    res.type('html').send(previewPage({ title: event.title, description, shareUrl, appPath }));
  });

  // GET /share/plans/:id — preview tags for a shared plan list, then the list in the app.
  app.get('/share/plans/:id', async (req, res) => {
    const plan = await getSharedPlan(req.params.id).catch(() => null);
    const appPath = `/shared/${encodeURIComponent(req.params.id)}`;
    const shareUrl = `${baseUrl(req)}/share/plans/${encodeURIComponent(req.params.id)}`;
    if (!plan) {
      res.status(404).type('html').send(previewPage({ title: 'Seattle Scout', description: 'This shared list was not found.', shareUrl, appPath: '/' }));
      return;
    }
    const count = plan.events.length;
    const titles = plan.events.slice(0, 3).map((event) => event.title).join(', ');
    const description = `${count} ${count === 1 ? 'event' : 'events'}: ${titles}${count > 3 ? ', and more' : ''}`;
    res.type('html').send(previewPage({ title: plan.title, description, shareUrl, appPath }));
  });
}
