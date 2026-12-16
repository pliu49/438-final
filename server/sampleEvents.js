import { toLocalIso } from '../src/utils/dates.js';

// Sample events served until the crawler has saved real ones (npm run crawl). Titles start with "Sample:"
// on purpose: the venues are real places, but these events are made up.
// Built on each request so the dates always sit in the coming days.
const at = (daysFromNow, hour, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, minute, 0, 0);
  return toLocalIso(date);
};

const make = (n, title, when, venueName, city, lat, lng, category, price) => ({
  id: `sample-${n}`,
  source: 'sample',
  title: `Sample: ${title}`,
  startsAt: when,
  venueName,
  city,
  lat,
  lng,
  category,
  price,
  url: null,
  image: null,
  performers: [],
});

export const getSampleEvents = () => [
  make(1, 'Indie Night', at(0, 20), 'Neumos', 'Seattle', 47.6143, -122.3197, 'Music', 25),
  make(2, 'Symphony Pops', at(1, 19, 30), 'Benaroya Hall', 'Seattle', 47.608, -122.3369, 'Music', 45),
  make(3, 'Hockey Night', at(2, 19), 'Climate Pledge Arena', 'Seattle', 47.6221, -122.354, 'Sports', 60),
  make(4, 'Comedy Showcase', at(2, 20, 30), 'Comedy Underground', 'Seattle', 47.6008, -122.3338, 'Comedy', 20),
  make(5, 'Musical Revue', at(3, 19, 30), '5th Avenue Theatre', 'Seattle', 47.6089, -122.334, 'Theater', 55),
  make(6, 'Late Jazz Set', at(3, 21), 'The Triple Door', 'Seattle', 47.6103, -122.3382, 'Music', 30),
  make(7, 'Basketball Doubleheader', at(4, 18), 'Hec Edmundson Pavilion', 'Seattle', 47.6504, -122.3003, 'Sports', 18),
  make(8, 'Club Night', at(5, 20), 'The Showbox', 'Seattle', 47.6086, -122.3405, 'Music', 35),
  make(9, 'Theatre Evening', at(6, 19), 'Meydenbauer Center', 'Bellevue', 47.6128, -122.2018, 'Theater', 40),
  make(10, 'Rock Show', at(8, 19, 30), 'Tacoma Dome', 'Tacoma', 47.2391, -122.4276, 'Music', 50),
];
