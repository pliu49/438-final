// List / Map switch. It only shows on narrow screens; on desktop both views sit side by side.
export function ViewToggle({ view, onChange }) {
  return (
    <div className="view-toggle" role="group" aria-label="Result view">
      {['list', 'map'].map((option) => (
        <button
          key={option}
          type="button"
          className={view === option ? 'active' : ''}
          aria-pressed={view === option}
          onClick={() => onChange(option)}
        >
          {option === 'list' ? 'List' : 'Map'}
        </button>
      ))}
    </div>
  );
}
