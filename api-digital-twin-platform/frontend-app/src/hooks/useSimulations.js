import { useState, useEffect } from 'react';
import apiClient from '../api/client';

export const useSimulations = () => {
    const [patterns, setPatterns] = useState([]);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchPatterns = async () => {
        try {
            const res = await apiClient.get('/twin/simulate/patterns');
            setPatterns(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            setError(err.message || 'Failed to fetch patterns');
        }
    };

    const runSimulation = async (pattern = 'normal', recordCount = 100, endpointId = null) => {
        try {
            setLoading(true);
            setResult(null);
            const res = await apiClient.post('/twin/simulate', {
                endpoint_id: endpointId,
                pattern,
                record_count: recordCount,
            });
            setResult(res.data);
            setError(null);
            return res.data;
        } catch (err) {
            setError(err.message || 'Simulation failed');
            return null;
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPatterns();
    }, []);

    return { patterns, result, loading, error, runSimulation };
};
