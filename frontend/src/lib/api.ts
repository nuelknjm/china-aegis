// Base URL of the backend. Empty = same origin (Netlify Server in production / `netlify dev`).
// Set VITE_API_URL (e.g. http://localhost:8000) to point at the standalone Python backend instead.
const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export const apiUrl = (path: string) => `${API_URL}${path}`;

export const wsUrl = (path: string) => {
  const base = API_URL || window.location.origin;
  return base.replace(/^http/, 'ws') + path;
};
