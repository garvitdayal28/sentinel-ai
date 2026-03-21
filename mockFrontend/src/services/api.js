import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:4000/api'
});

export const getStatus = () => api.get('/status');
export const getEmployees = () => api.get('/employees');
export const getEventLog = () => api.get('/events/log');

export const toggleStreaming = (active) => api.post('/streaming/toggle', { active });
export const toggleResignation = (userId, status) => api.post('/employees/resignation', { user_id: userId, status });
export const triggerScenario = (type, userId, mode = "once") => api.post('/scenarios/trigger', { type, user_id: userId, mode });
export const stopContinuousScenario = (userId) => api.post('/scenarios/stop_continuous', { user_id: userId });
export const updateSettings = (indraUrl, apiKey) => api.post('/settings', { indra_url: indraUrl, api_key: apiKey });
export const sendManualEvent = (eventData) => api.post('/events/manual', eventData);
