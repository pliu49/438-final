// The feeds the crawler reads. Every one is an iCal (.ics) feed its owner publishes for subscribing,
// so reading it is the use it was made for. Check a site's terms before adding a new source.
//
// Fields:
//   id            short name, used in event ids and in `npm run crawl -- --only <id>`
//   name          shown as the event's source
//   url           the .ics feed
//   enabled       false to skip it without deleting it
//   price         price for every event in the feed when known (the library's events are free); else null
//   fallbackVenue a key in venues.js for events whose location matches no venue (e.g. a campus); else null
export const SOURCES = [
  {
    id: 'uw',
    name: 'UW Seattle campus calendar',
    // Linked as "iCal" on https://www.trumba.com/events-calendar/wa/seattle/sea_campus
    // If this URL fails, open that page and copy the iCal link from it.
    url: 'https://www.trumba.com/calendars/sea_campus.ics',
    enabled: true,
    price: null,
    fallbackVenue: 'uw-campus',
  },
  {
    id: 'spl',
    name: 'Seattle Public Library',
    // The library's event calendar (https://www.spl.org/event-calendar) is a Trumba calendar named "kalendaro".
    url: 'https://www.trumba.com/calendars/kalendaro.ics',
    enabled: true,
    price: 0,
    fallbackVenue: null,
  },
];
