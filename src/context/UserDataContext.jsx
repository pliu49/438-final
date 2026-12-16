import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { hasFirebase } from '../config';
import { useAuth } from './AuthContext';

const PLANS_KEY = 'scout.plans';
const PROFILE_KEY = 'scout.profile';

export const DEFAULT_PROFILE = { neighborhood: '', favoriteCategories: [], radiusMiles: 25 };

const readLocal = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const UserDataContext = createContext(null);

// Saved plans and profile settings.
// Signed in with Firebase: stored in Firestore at users/{uid}/plans/{eventId} and users/{uid}.
// No Firebase keys yet: stored in localStorage so the app still works.
export function UserDataProvider({ children }) {
  const { user } = useAuth();
  const [plans, setPlans] = useState(() => (hasFirebase ? {} : readLocal(PLANS_KEY, {})));
  const [profile, setProfile] = useState(() =>
    hasFirebase ? DEFAULT_PROFILE : { ...DEFAULT_PROFILE, ...readLocal(PROFILE_KEY, {}) },
  );

  useEffect(() => {
    if (!hasFirebase) return undefined;
    if (!user) {
      setPlans({});
      setProfile(DEFAULT_PROFILE);
      return undefined;
    }
    getDoc(doc(db, 'users', user.uid)).then((snapshot) => {
      setProfile({ ...DEFAULT_PROFILE, ...(snapshot.exists() ? snapshot.data() : {}) });
    });
    return onSnapshot(collection(db, 'users', user.uid, 'plans'), (snapshot) => {
      setPlans(Object.fromEntries(snapshot.docs.map((item) => [item.id, item.data()])));
    });
  }, [user]);

  useEffect(() => {
    if (!hasFirebase) localStorage.setItem(PLANS_KEY, JSON.stringify(plans));
  }, [plans]);

  useEffect(() => {
    if (!hasFirebase) localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  }, [profile]);

  const savePlan = useCallback(
    async (event) => {
      if (hasFirebase) {
        await setDoc(doc(db, 'users', user.uid, 'plans', event.id), event);
      } else {
        setPlans((previous) => ({ ...previous, [event.id]: event }));
      }
    },
    [user],
  );

  const removePlan = useCallback(
    async (eventId) => {
      if (hasFirebase) {
        await deleteDoc(doc(db, 'users', user.uid, 'plans', eventId));
      } else {
        setPlans((previous) => {
          const { [eventId]: removed, ...rest } = previous;
          return rest;
        });
      }
    },
    [user],
  );

  const saveProfile = useCallback(
    async (nextProfile) => {
      if (hasFirebase) {
        await setDoc(doc(db, 'users', user.uid), nextProfile);
      }
      setProfile(nextProfile);
    },
    [user],
  );

  const value = useMemo(
    () => ({
      plans,
      planList: Object.values(plans).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
      profile,
      // With Firebase configured, saving needs an account; without it, anyone can save locally.
      canSave: !hasFirebase || Boolean(user),
      savePlan,
      removePlan,
      saveProfile,
    }),
    [plans, profile, user, savePlan, removePlan, saveProfile],
  );

  return <UserDataContext.Provider value={value}>{children}</UserDataContext.Provider>;
}

export function useUserData() {
  const value = useContext(UserDataContext);
  if (!value) throw new Error('useUserData must be used inside UserDataProvider');
  return value;
}
