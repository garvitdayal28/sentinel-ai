import axios from 'axios';

const API_URL = 'http://localhost:4000/api';

const api = axios.create({
  baseURL: API_URL,
});

export const getStatus = () => api.get('/status');
export const toggleStreaming = (active) => api.post('/streaming/toggle', { active });
export const triggerScenario = (type, userId) => api.post('/scenarios/trigger', { type, user_id: userId });
export const getEmployees = () => api.get('/employees');
export const toggleResignation = (userId, status) => api.post('/employees/resignation', { user_id: userId, status });

export default api;
