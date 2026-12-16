import { LEAD_TIME_OPTIONS, useReminders } from '../context/RemindersContext';

// The "Reminders" panel on My Plans: turn push notifications on or off and pick when they arrive.
export function ReminderSettings() {
  const { enabled, minutesBefore, status, message, enable, disable, test, setMinutesBefore } = useReminders();

  if (status === 'unsupported') {
    return (
      <section className="reminders" aria-label="Reminders">
        <h2>Reminders</h2>
        <p className="reminders-note">
          This browser can't receive push notifications. Try Chrome, Edge or Firefox, or Safari on a Mac. On an
          iPhone, add Seattle Scout to your Home Screen first.
        </p>
      </section>
    );
  }

  return (
    <section className="reminders" aria-label="Reminders">
      <div className="reminders-row">
        <div>
          <h2>Reminders</h2>
          <p className="reminders-note">Get a notification before each saved event, even when this tab is closed.</p>
        </div>
        <button
          type="button"
          className={`button ${enabled ? '' : 'button-primary'}`}
          onClick={enabled ? disable : enable}
          disabled={status === 'working'}
          aria-pressed={enabled}
        >
          {enabled ? 'Turn off' : 'Turn on reminders'}
        </button>
      </div>
      {enabled && (
        <div className="reminders-row">
          <label className="reminders-lead">
            Remind me
            <select value={String(minutesBefore)} onChange={(event) => setMinutesBefore(Number(event.target.value))}>
              {LEAD_TIME_OPTIONS.map(([minutes, label]) => (
                <option key={minutes} value={String(minutes)}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="link-button" onClick={test}>
            Send a test notification
          </button>
        </div>
      )}
      {message && (
        <p className={`reminders-note${status === 'error' || status === 'denied' ? ' reminders-error' : ''}`} role="status">
          {message}
        </p>
      )}
    </section>
  );
}
