/**
 * INDRA â€” API Service
 * Axios instance pointing to Flask backend with interceptors.
 */

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor â€” attach auth token
api.interceptors.request.use(
  (config) => {
    // TODO: Attach Firebase Auth ID token
    // const token = await auth.currentUser?.getIdToken();
    // if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor â€” handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Redirect to login on auth failure
      window.location.href = '/login';
    }
    console.error('[API Error]', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// â”€â”€â”€ API Methods â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export const ingestEvents = (events) =>
  api.post('/ingest', { events });

export const triggerAnalysis = (userIds = [], forceAll = false) =>
  api.post('/analyze', { user_ids: userIds, force_all: forceAll });

export const getAlerts = (params = {}) =>
  api.get('/alerts', { params });

export const updateAlert = (alertId, data) =>
  api.patch(`/alerts/${alertId}`, data);

export const getUsers = (params = {}) =>
  api.get('/users', { params });

export const getUserProfile = (userId) =>
  api.get(`/user/${userId}`);

export const healthCheck = () =>
  api.get('/health');

export default api;
