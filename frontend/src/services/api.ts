import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
  withCredentials: true,
});

export function setAccessToken(token: string | null) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
}

export function setCsrfToken(token: string | null) {
  if (token) api.defaults.headers.common['X-CSRF-Token'] = token;
  else delete api.defaults.headers.common['X-CSRF-Token'];
}

export const getCsrf = () => api.get<{ csrfToken: string }>('/api/csrf');
