// Feeds give a venue name or address, not coordinates. The app needs lat/lng for distance and the map,
// so each known venue is listed here with approximate coordinates (good enough for distance sorting).
// An event's location is matched against each venue's `match` words (case-insensitive).
// Add a venue whenever `npm run crawl` lists a location as unmatched.
export const VENUES = {
  // ---- UW Seattle campus ----
  'kane-hall': { name: 'Kane Hall', city: 'Seattle', lat: 47.6566, lng: -122.3091, match: ['kane hall'] },
  hub: { name: 'Husky Union Building (HUB)', city: 'Seattle', lat: 47.6554, lng: -122.3051, match: ['husky union'] },
  suzzallo: { name: 'Suzzallo Library', city: 'Seattle', lat: 47.6557, lng: -122.308, match: ['suzzallo'] },
  odegaard: { name: 'Odegaard Library', city: 'Seattle', lat: 47.6564, lng: -122.3104, match: ['odegaard'] },
  'meany-hall': { name: 'Meany Hall', city: 'Seattle', lat: 47.6553, lng: -122.3109, match: ['meany'] },
  'henry-art': { name: 'Henry Art Gallery', city: 'Seattle', lat: 47.6564, lng: -122.3115, match: ['henry art'] },
  burke: { name: 'Burke Museum', city: 'Seattle', lat: 47.6602, lng: -122.3108, match: ['burke museum'] },
  'allen-center': { name: 'Paul G. Allen Center', city: 'Seattle', lat: 47.6533, lng: -122.3059, match: ['allen center', 'cse2', 'gates center'] },
  'husky-stadium': { name: 'Husky Stadium', city: 'Seattle', lat: 47.6503, lng: -122.3016, match: ['husky stadium'] },
  'hec-ed': { name: 'Hec Edmundson Pavilion', city: 'Seattle', lat: 47.6504, lng: -122.3003, match: ['hec ed', 'alaska airlines arena'] },
  'uw-campus': { name: 'UW Seattle campus', city: 'Seattle', lat: 47.6553, lng: -122.3035, match: [] },

  // ---- Seattle Public Library branches ----
  'spl-central': { name: 'Central Library', city: 'Seattle', lat: 47.6067, lng: -122.3325, match: ['central library'] },
  'spl-ballard': { name: 'Ballard Branch', city: 'Seattle', lat: 47.668, lng: -122.3853, match: ['ballard branch'] },
  'spl-capitol-hill': { name: 'Capitol Hill Branch', city: 'Seattle', lat: 47.6232, lng: -122.3192, match: ['capitol hill branch'] },
  'spl-university': { name: 'University Branch', city: 'Seattle', lat: 47.6634, lng: -122.3157, match: ['university branch'] },
  'spl-fremont': { name: 'Fremont Branch', city: 'Seattle', lat: 47.6509, lng: -122.3505, match: ['fremont branch'] },
  'spl-green-lake': { name: 'Green Lake Branch', city: 'Seattle', lat: 47.6799, lng: -122.3274, match: ['green lake branch'] },
  'spl-northgate': { name: 'Northgate Branch', city: 'Seattle', lat: 47.7067, lng: -122.3254, match: ['northgate branch'] },
  'spl-douglass-truth': { name: 'Douglass-Truth Branch', city: 'Seattle', lat: 47.6043, lng: -122.302, match: ['douglass-truth', 'douglass truth'] },
  'spl-beacon-hill': { name: 'Beacon Hill Branch', city: 'Seattle', lat: 47.5686, lng: -122.3114, match: ['beacon hill branch'] },
  'spl-west-seattle': { name: 'West Seattle Branch', city: 'Seattle', lat: 47.5626, lng: -122.3807, match: ['west seattle branch'] },
  // Coordinates below are from OpenStreetMap (Nominatim) for each Seattle Public Library branch.
  'spl-broadview': { name: 'Broadview Branch', city: 'Seattle', lat: 47.7229, lng: -122.3561, match: ['broadview branch'] },
  'spl-lake-city': { name: 'Lake City Branch', city: 'Seattle', lat: 47.7198, lng: -122.2981, match: ['lake city branch'] },
  'spl-greenwood': { name: 'Greenwood Branch', city: 'Seattle', lat: 47.6874, lng: -122.3548, match: ['greenwood branch'] },
  'spl-high-point': { name: 'High Point Branch', city: 'Seattle', lat: 47.5481, lng: -122.3759, match: ['high point branch'] },
  'spl-rainier-beach': { name: 'Rainier Beach Branch', city: 'Seattle', lat: 47.5213, lng: -122.2705, match: ['rainier beach branch'] },
  'spl-south-park': { name: 'South Park Branch', city: 'Seattle', lat: 47.5263, lng: -122.3226, match: ['south park branch'] },
  'spl-newholly': { name: 'NewHolly Branch', city: 'Seattle', lat: 47.539, lng: -122.291, match: ['newholly branch'] },
  'spl-magnolia': { name: 'Magnolia Branch', city: 'Seattle', lat: 47.6454, lng: -122.4014, match: ['magnolia branch'] },
  'spl-southwest': { name: 'Southwest Branch', city: 'Seattle', lat: 47.5225, lng: -122.3763, match: ['southwest branch'] },
  'spl-queen-anne': { name: 'Queen Anne Branch', city: 'Seattle', lat: 47.6338, lng: -122.3628, match: ['queen anne branch'] },
  'spl-wallingford': { name: 'Wallingford Branch', city: 'Seattle', lat: 47.6612, lng: -122.3388, match: ['wallingford branch'] },
  'spl-chinatown-id': { name: 'International District/Chinatown Branch', city: 'Seattle', lat: 47.5962, lng: -122.3226, match: ['chinatown branch', 'international district'] },
  'spl-delridge': { name: 'Delridge Branch', city: 'Seattle', lat: 47.5532, lng: -122.3633, match: ['delridge branch'] },
  'spl-columbia': { name: 'Columbia Branch', city: 'Seattle', lat: 47.5599, lng: -122.287, match: ['columbia branch'] },
  'spl-madrona': { name: 'Madrona-Sally Goldmark Branch', city: 'Seattle', lat: 47.6127, lng: -122.29, match: ['madrona'] },
  'spl-northeast': { name: 'Northeast Branch', city: 'Seattle', lat: 47.6779, lng: -122.2907, match: ['northeast branch'] },
  'spl-montlake': { name: 'Montlake Branch', city: 'Seattle', lat: 47.6405, lng: -122.3024, match: ['montlake branch'] },
};

// Online events can't be placed on a map, so the crawler skips them.
export const ONLINE_WORDS = ['zoom', 'online', 'virtual', 'webinar', 'teams meeting', 'livestream'];

export function findVenue(location = '') {
  const text = location.toLowerCase();
  if (!text) return null;
  const entry = Object.entries(VENUES).find(([, venue]) => venue.match.some((word) => text.includes(word)));
  return entry ? { key: entry[0], ...entry[1] } : null;
}
