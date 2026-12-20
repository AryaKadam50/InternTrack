import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim() || 'http://localhost:3000/api';

export const TOKEN_STORAGE_KEY = 'interntrack_token';
export const USER_STORAGE_KEY = 'interntrack_user';

let onUnauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  onUnauthorizedHandler = handler;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection.';
  }
  if (!error.response) {
    return 'Unable to reach the server. Please verify the backend is running.';
  }
  return fallback;
};

export const authApi = {
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
};

export const applicationsApi = {
  list: async (params = {}) => {
    const cleanParams = {};
    if (params.status) cleanParams.status = params.status;
    if (params.search?.trim()) cleanParams.search = params.search.trim();

    const { data } = await api.get('/applications', { params: cleanParams });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/applications/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/applications', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/applications/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/applications/${id}`);
    return data;
  },
};

export default api;
