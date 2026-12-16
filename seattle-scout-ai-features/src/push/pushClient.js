// Browser side of push reminders: the service worker, the permission prompt, and the subscription.

export const isPushSupported = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (!response.ok && response.status !== 204) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Reminder request failed (${response.status}).`);
  }
  return response.status === 204 ? null : response.json();
}

// The browser wants the server's public key as bytes.
function keyToBytes(base64Url) {
  const base64 = `${base64Url}${'='.repeat((4 - (base64Url.length % 4)) % 4)}`.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

const registration = () => navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready);

// The current subscription, or null when this browser has none.
export async function currentSubscription() {
  if (!isPushSupported()) return null;
  return (await registration()).pushManager.getSubscription();
}

// Asks for permission (the browser shows its prompt) and subscribes this browser.
export async function subscribe() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    const error = new Error(
      permission === 'denied'
        ? 'Notifications are blocked for this site. Allow them in your browser settings, then try again.'
        : 'Notifications were not allowed.',
    );
    error.permission = permission;
    throw error;
  }
  const reg = await registration();
  const existing = await reg.pushManager.getSubscription();
  if (existing) return existing;
  const { publicKey } = await api('/api/push/key');
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(publicKey) });
}

export async function unsubscribe() {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await api('/api/push/reminders', { method: 'DELETE', body: JSON.stringify({ endpoint: subscription.endpoint }) });
  await subscription.unsubscribe();
}

// Replaces this browser's reminders on the server with one per saved event.
export function syncReminders(subscription, plans, minutesBefore) {
  const events = plans.map(({ id, title, startsAt, allDay, venueName }) => ({ id, title, startsAt, allDay, venueName }));
  return api('/api/push/reminders', {
    method: 'PUT',
    body: JSON.stringify({ subscription: subscription.toJSON(), minutesBefore, events }),
  });
}

export function sendTest(subscription) {
  return api('/api/push/test', { method: 'POST', body: JSON.stringify({ subscription: subscription.toJSON() }) });
}
