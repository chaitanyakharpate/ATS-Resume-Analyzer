import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const resumeAPI = {
  list: () => api.get('/resumes'),
  analyze: (formData) =>
    api.post('/resumes/analyze', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  download: (id) => api.get(`/resumes/${id}/download`, { responseType: 'blob' }),
  improved: (id) => api.get(`/resumes/${id}/improved`, { responseType: 'blob' }),
};

export const applicationAPI = {
  list: () => api.get('/applications'),
  analytics: () => api.get('/applications/analytics'),
  calendar: () => api.get('/applications/calendar'),
  create: (data) => api.post('/applications', data),
  update: (id, data) => api.put(`/applications/${id}`, data),
  delete: (id) => api.delete(`/applications/${id}`),
  remind: (id) => api.post(`/applications/${id}/remind`),
  runReminders: () => api.post('/applications/reminders/run'),
};

export const chatAPI = {
  history: () => api.get('/chat/history'),
  send: (message) => api.post('/chat', { message }),
  clear: () => api.delete('/chat/history'),
};

export const adminAPI = {
  stats: () => api.get('/admin/stats'),
  users: () => api.get('/admin/users'),
};

export default api;
