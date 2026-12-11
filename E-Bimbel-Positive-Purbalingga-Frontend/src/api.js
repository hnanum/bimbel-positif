import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 15000,
    headers: {
        Accept: 'application/json',
    },
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('auth_token');

        const path = (config.url || '').split('?')[0];

        const publicEndpoints = [
            '/register',
            '/login',
        ];

        const isPublicEndpoint = publicEndpoints.includes(path);

        if (isPublicEndpoint) {
            delete config.headers.Authorization;
        } else if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

export default api;
