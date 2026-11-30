import Constants from 'expo-constants';

/** Backend REST API root (Express + Postgres — same backend the web app uses). */
export const API_URL: string = (
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ||
  'https://backend-resultgen.onrender.com/api'
).replace(/\/$/, '');
