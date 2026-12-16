import { CATEGORIES } from '../utils/categories';

const DATE_OPTIONS = [
  ['any', 'Any date'],
  ['today', 'Today'],
  ['weekend', 'This weekend'],
  ['week', 'Next 7 days'],
];
const PRICE_OPTIONS = [
  ['any', 'Any price'],
  ['0', 'Free'],
  ['25', 'Under $25'],
  ['50', 'Under $50'],
  ['100', 'Under $100'],
];
const DISTANCE_OPTIONS = [5, 10, 25, 50];

// Controlled filter controls. Every value is a string; DiscoverPage turns them into numbers when filtering.
export function FilterBar({ filters, onChange }) {
  const update = (key) => (event) => onChange({ ...filters, [key]: event.target.value });

  return (
    <form className="filter-bar" onSubmit={(event) => event.preventDefault()} aria-label="Filters">
      <label>
        Date
        <select value={filters.date} onChange={update('date')}>
          {DATE_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Category
        <select value={filters.category} onChange={update('category')}>
          <option value="all">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>
      <label>
        Price
        <select value={filters.price} onChange={update('price')}>
          {PRICE_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Distance
        <select value={filters.distance} onChange={update('distance')}>
          {DISTANCE_OPTIONS.map((miles) => (
            <option key={miles} value={String(miles)}>
              Within {miles} mi
            </option>
          ))}
        </select>
      </label>
    </form>
  );
}
