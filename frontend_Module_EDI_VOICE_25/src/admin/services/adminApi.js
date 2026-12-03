/**
 * Admin API Service
 * All backend API endpoints for admin panel
 */

import axios from 'axios';

// Same-origin by default so the admin panel works on Netlify. During local
// development Vite proxies /api to the backend (see vite.config.js).
const API_ROOT = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const API_BASE = `${API_ROOT}/api/admin`;

const api = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const adminAPI = {
    // Authentication
    auth: {
        login: (credentials) => api.post('/auth/login', credentials),
        logout: () => api.post('/auth/logout'),
        me: () => api.get('/auth/me'),
    },

    // Departments
    departments: {
        getAll: () => api.get('/departments'),
        getOne: (id) => api.get(`/departments/${id}`),
        create: (data) => api.post('/departments', data),
        update: (id, data) => api.put(`/departments/${id}`, data),
        delete: (id) => api.delete(`/departments/${id}`),
    },

    // Faculty
    faculty: {
        getAll: () => api.get('/faculty'),
        getOne: (id) => api.get(`/faculty/${id}`),
        create: (data) => api.post('/faculty', data),
        update: (id, data) => api.put(`/faculty/${id}`, data),
        delete: (id) => api.delete(`/faculty/${id}`),
    },

    // Courses
    courses: {
        getAll: () => api.get('/courses'),
        getOne: (id) => api.get(`/courses/${id}`),
        create: (data) => api.post('/courses', data),
        update: (id, data) => api.put(`/courses/${id}`, data),
        delete: (id) => api.delete(`/courses/${id}`),
    },

    // Hostels
    hostels: {
        getAll: () => api.get('/hostels'),
        create: (data) => api.post('/hostels', data),
        update: (id, data) => api.put(`/hostels/${id}`, data),
        delete: (id) => api.delete(`/hostels/${id}`),
    },

    // Notices
    notices: {
        getAll: () => api.get('/notices'),
        create: (data) => api.post('/notices', data),
        update: (id, data) => api.put(`/notices/${id}`, data),
        delete: (id) => api.delete(`/notices/${id}`),
    },

    // FAQs
    faqs: {
        getAll: () => api.get('/faqs'),
        create: (data) => api.post('/faqs', data),
        update: (id, data) => api.put(`/faqs/${id}`, data),
        delete: (id) => api.delete(`/faqs/${id}`),
    },

    // Documents
    documents: {
        getAll: () => api.get('/documents'),
        upload: (formData) => api.post('/documents/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        }),
        delete: (id) => api.delete(`/documents/${id}`),
        reindex: () => api.post('/documents/reindex'),
    },

    // System
    system: {
        getStats: () => api.get('/system/stats'),
        reindex: () => api.post('/system/reindex'),
    },
};

export default api;
