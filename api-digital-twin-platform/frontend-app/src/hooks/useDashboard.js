import { useState, useEffect } from 'react';
import apiClient from '../api/client';

export const useDashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            const response = await apiClient.get('/dashboard/overview');
            const d = response.data;
            const hm = d.health_metrics || {};
            const ro = d.risk_overview || {};
            const ts = d.telemetry_stats || {};
            const al = d.alerts_summary || {};

            setData({
                risk_score: Math.round(ro.average_score * 100) || 0,
                endpoints: d.endpoint_count || 0,
                services: d.service_count || 0,
                events_per_sec: ts.processed_records ? `${(ts.processed_records / 60).toFixed(1)}k` : "0",
                health_score: hm.health_score || 0,
                bottom_stats: {
                    zombies: hm.zombie_endpoints || 0,
                    latency: `${(hm.avg_latency_ms || 0).toFixed(0)}ms`,
                    leakage_risk: (ro.distribution?.high || 0) > 0 ? "HIGH" : "LOW",
                    anomalies: al.open_alerts || 0,
                },
                risk_distribution: ro.distribution || {},
                alerts: al,
                telemetry: ts,
            });
            setError(null);
        } catch (err) {
            setError(err.message || 'Failed to fetch dashboard data');
            setData(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
        // Optional polling every 15s
        // const interval = setInterval(fetchDashboard, 15000);
        // return () => clearInterval(interval);
    }, []);

    return { data, loading, error, refetch: fetchDashboard };
};
