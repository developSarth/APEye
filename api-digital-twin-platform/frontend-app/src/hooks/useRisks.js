import { useState, useEffect } from 'react';
import apiClient from '../api/client';

export const useRisks = () => {
    const [riskSummary, setRiskSummary] = useState(null);
    const [zombies, setZombies] = useState([]);
    const [anomalies, setAnomalies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchRisks = async () => {
        try {
            setLoading(true);
            const [scoresRes, zombieRes, anomalyRes] = await Promise.all([
                apiClient.get('/risk/scores'),
                apiClient.post('/risk/detect-zombies'),
                apiClient.post('/risk/detect-anomalies'),
            ]);
            setRiskSummary(scoresRes.data || null);
            setZombies(zombieRes.data?.results || []);
            setAnomalies(anomalyRes.data?.results || []);
            setError(null);
        } catch (err) {
            setError(err.message || 'Failed to fetch risk data');
        } finally {
            setLoading(false);
        }
    };

    const runAnalysis = async (endpointId = null) => {
        try {
            setLoading(true);
            const res = await apiClient.post('/risk/analyze', { endpoint_id: endpointId });
            await fetchRisks();
            return res.data;
        } catch (err) {
            setError(err.message || 'Analysis failed');
            return null;
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRisks();
    }, []);

    return { riskSummary, zombies, anomalies, loading, error, refetch: fetchRisks, runAnalysis };
};
