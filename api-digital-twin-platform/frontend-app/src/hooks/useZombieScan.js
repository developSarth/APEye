import { useState } from 'react';
import apiClient from '../api/client';

export const useZombieScan = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [result, setResult] = useState(null);

    const scan = async (repoUrl, branch) => {
        try {
            setLoading(true);
            setError(null);
            setResult(null);
            const payload = { repo_url: repoUrl };
            if (branch) payload.branch = branch;
            const response = await apiClient.post('/zombie/scan', payload);
            setResult(response.data.results);
            return response.data.results;
        } catch (err) {
            const message = err.response?.data?.detail || err.message || 'Scan failed';
            setError(message);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const fetchResults = async () => {
        try {
            const response = await apiClient.get('/zombie/results');
            if (response.data.results) {
                setResult(response.data.results);
            }
            return response.data.results;
        } catch {
            return null;
        }
    };

    const clearResults = () => {
        setResult(null);
        setError(null);
    };

    return { scan, fetchResults, clearResults, loading, error, result };
};
