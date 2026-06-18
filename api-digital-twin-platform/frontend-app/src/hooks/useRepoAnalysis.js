import { useState } from 'react';
import apiClient from '../api/client';

export const useRepoAnalysis = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [result, setResult] = useState(null);

    const analyze = async (repoUrl) => {
        try {
            setLoading(true);
            setError(null);
            setResult(null);
            const response = await apiClient.post('/repo/analyze', { repo_url: repoUrl });
            setResult(response.data.results);
            return response.data.results;
        } catch (err) {
            const message = err.response?.data?.detail || err.message || 'Analysis failed';
            setError(message);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const fetchResults = async () => {
        try {
            const response = await apiClient.get('/repo/results');
            if (response.data.results) {
                setResult(response.data.results);
            }
            return response.data.results;
        } catch {
            return null;
        }
    };

    return { analyze, fetchResults, loading, error, result };
};
