// In development the Vite proxy forwards /api to the Express server, so the
// base URL can stay empty. In production set VITE_API_URL to the deployed API.
export const API = import.meta.env.VITE_API_URL || '';

export const authHeaders = (user) => ({ Authorization: `Bearer ${user.token}` });
