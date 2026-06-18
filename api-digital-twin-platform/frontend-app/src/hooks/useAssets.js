import { useState, useEffect } from 'react';
import apiClient from '../api/client';

export const useAssets = () => {
    const [endpoints, setEndpoints] = useState([]);
    const [services, setServices] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchAssets = async () => {
        try {
            setLoading(true);
            const [epRes, svcRes, statsRes] = await Promise.all([
                apiClient.get('/discovery/endpoints'),
                apiClient.get('/discovery/services'),
                apiClient.get('/discovery/stats'),
            ]);
            setEndpoints(Array.isArray(epRes.data) ? epRes.data : []);
            setServices(svcRes.data?.services || svcRes.data || []);
            setStats(statsRes.data || null);
            setError(null);
        } catch (err) {
            setError(err.message || 'Failed to fetch assets');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAssets();
    }, []);

    return { endpoints, services, stats, loading, error, refetch: fetchAssets };
};
