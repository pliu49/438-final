import { buildCalendarFile, calendarFileName, googleCalendarUrl } from '../utils/calendarExport';

// Starts a browser download of an .ics file built in the browser (no request to the API).
export function downloadCalendarFile(events, fileName, calendarName) {
  const text = buildCalendarFile(events, { name: calendarName });
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// "Add to calendar" for one event: an .ics file (Apple Calendar, Outlook, most phone calendars)
// or a Google Calendar link.
export function AddToCalendar({ event }) {
  return (
    <div className="add-to-calendar" role="group" aria-label="Add to your calendar">
      <button
        type="button"
        className="button"
        onClick={() => downloadCalendarFile([event], calendarFileName(event.title), event.title)}
      >
        Add to calendar (.ics)
      </button>
      <a className="button" href={googleCalendarUrl(event)} target="_blank" rel="noreferrer">
        Google Calendar
      </a>
    </div>
  );
}
