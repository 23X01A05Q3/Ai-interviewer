import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const interviewAPI = {
  start: (data) => api.post('/interview/start', data),
  submitAnswer: (data) => api.post('/interview/submit-answer', data),
  complete: (data) => api.post('/interview/complete', data),
  getHistory: () => api.get('/interview/history'),
  getInterview: (id) => api.get(`/interview/${id}`),
  getStats: () => api.get('/interview/stats'),
};

export const analysisAPI = {
  getAnalysis: (id) => api.get(`/analysis/${id}`),
  getProgress: () => api.get('/analysis/progress'),
  getHistory: () => api.get('/analysis/history'),
};

export const agentAPI = {
  chat: (data) => api.post('/agent/chat', data),
  suggestAnswer: (data) => api.post('/agent/suggest-answer', data),
  generateQuestion: (data) => api.post('/agent/generate-question', data),
};

export default api;