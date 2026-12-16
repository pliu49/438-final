const env = import.meta.env;

// A value that is missing or still the "YOUR_..." placeholder from .env.example.
const isPlaceholder = (value) => !value || value.startsWith('YOUR_');

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
export const hasFirebase =
  !isPlaceholder(firebaseConfig.apiKey) && !isPlaceholder(firebaseConfig.projectId);
