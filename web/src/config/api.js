// Centralized API & Socket base URL configuration.
// Uses REACT_APP_API_URL in production (e.g. Vercel) and falls back to localhost for local dev.
export const API_BASE_URL = (
  process.env.REACT_APP_API_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  'http://localhost:5000'
).replace(/\/+$/, '');

export const apiUrl = (path = '') => {
  if (!path) return API_BASE_URL;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
};

