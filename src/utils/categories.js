export const CATEGORIES = ['Music', 'Arts', 'Theater', 'Comedy', 'Sports', 'Talks', 'Workshops', 'Community', 'Other'];

// First match wins, so more specific words come before general ones.
const RULES = [
  ['Comedy', ['comedy', 'stand-up', 'standup', 'improv']],
  ['Theater', ['theater', 'theatre', 'play reading', 'musical', 'opera', 'dance performance', 'ballet']],
  ['Music', ['concert', 'music', 'jazz', 'choir', 'orchestra', 'symphony', 'recital', 'band', 'dj', 'karaoke']],
  ['Sports', ['tournament', 'huskies vs', 'basketball', 'football', 'soccer', 'volleyball', '5k', 'fun run', 'fitness', 'yoga']],
  ['Workshops', ['workshop', 'class', 'training', 'tutorial', 'hands-on', 'clinic', 'help session', 'tax help']],
  ['Talks', ['lecture', 'talk', 'seminar', 'colloquium', 'panel', 'author', 'reading', 'book club', 'discussion', 'symposium', 'conversation']],
  ['Arts', ['exhibit', 'exhibition', 'gallery', 'museum', 'art', 'film', 'screening', 'craft', 'zine', 'poetry']],
  ['Community', ['festival', 'market', 'fair', 'volunteer', 'meetup', 'social', 'celebration', 'party', 'story time', 'storytime', 'family']],
];

const hasWord = (text, word) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text);

// Picks a filter category from an event's words: its feed categories, title and description.
export function categorizeText(...parts) {
  const text = parts.filter(Boolean).join(' ').toLowerCase();
  const match = RULES.find(([, words]) => words.some((word) => hasWord(text, word)));
  return match ? match[0] : 'Other';
}
