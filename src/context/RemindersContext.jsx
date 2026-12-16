import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { currentSubscription, isPushSupported, sendTest, subscribe, syncReminders, unsubscribe } from '../push/pushClient';
import { useUserData } from './UserDataContext';

const SETTINGS_KEY = 'scout.reminders';
export const LEAD_TIME_OPTIONS = [
  [15, '15 minutes before'],
  [60, '1 hour before'],
  [180, '3 hours before'],
  [1440, '1 day before'],
];

const readSettings = () => {
  try {
    return { enabled: false, minutesBefore: 60, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
  } catch {
    return { enabled: false, minutesBefore: 60 };
  }
};

const RemindersContext = createContext(null);

// Push reminders before saved events. Lives above every page, so saving an event on Discover
// also updates its reminder.
export function RemindersProvider({ children }) {
  const { planList } = useUserData();
  const [settings, setSettings] = useState(readSettings);
  const [status, setStatus] = useState(() => (isPushSupported() ? 'idle' : 'unsupported'));
  const [message, setMessage] = useState('');
  const syncTimer = useRef(null);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  // Keep the server's reminders matching the saved plans (waits half a second so quick changes batch up).
  useEffect(() => {
    if (!settings.enabled || !isPushSupported()) return undefined;
    clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(async () => {
      try {
        const subscription = await currentSubscription();
        if (!subscription) {
          setSettings((previous) => ({ ...previous, enabled: false }));
          setMessage('Reminders were turned off in this browser. Turn them on again to keep getting them.');
          return;
        }
        const { scheduled } = await syncReminders(subscription, planList, settings.minutesBefore);
        setStatus('on');
        setMessage(`${scheduled} ${scheduled === 1 ? 'reminder' : 'reminders'} scheduled.`);
      } catch (error) {
        setStatus('error');
        setMessage(error.message);
      }
    }, 500);
    return () => clearTimeout(syncTimer.current);
  }, [settings.enabled, settings.minutesBefore, planList]);

  const enable = useCallback(async () => {
    setStatus('working');
    setMessage('');
    try {
      await subscribe();
      setSettings((previous) => ({ ...previous, enabled: true }));
      setStatus('on');
    } catch (error) {
      setStatus(error.permission === 'denied' ? 'denied' : 'error');
      setMessage(
        error.permission
          ? error.message
          : `Couldn't turn on reminders (${error.message}). Push notifications don't work in private or incognito windows.`,
      );
    }
  }, []);

  const disable = useCallback(async () => {
    setStatus('working');
    try {
      await unsubscribe();
    } catch {
      // Still turn reminders off here even if the server could not be reached.
    }
    setSettings((previous) => ({ ...previous, enabled: false }));
    setStatus('idle');
    setMessage('Reminders are off.');
  }, []);

  const test = useCallback(async () => {
    try {
      const subscription = await currentSubscription();
      if (!subscription) throw new Error('Turn reminders on first.');
      await sendTest(subscription);
      setMessage('Test notification sent.');
    } catch (error) {
      setMessage(error.message);
    }
  }, []);

  const setMinutesBefore = useCallback((minutesBefore) => {
    setSettings((previous) => ({ ...previous, minutesBefore }));
  }, []);

  const value = useMemo(
    () => ({ ...settings, status, message, enable, disable, test, setMinutesBefore }),
    [settings, status, message, enable, disable, test, setMinutesBefore],
  );
  return <RemindersContext.Provider value={value}>{children}</RemindersContext.Provider>;
}

export function useReminders() {
  const value = useContext(RemindersContext);
  if (!value) throw new Error('useReminders must be used inside RemindersProvider');
  return value;
}
