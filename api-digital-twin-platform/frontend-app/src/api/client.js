import axios from 'axios';

// Create an Axios instance with base URL pointing to the FastAPI backend
const apiClient = axios.create({
    baseURL: '/api/v1',
    headers: {
        'Content-Type': 'application/json',
    },
});

export default apiClient;
