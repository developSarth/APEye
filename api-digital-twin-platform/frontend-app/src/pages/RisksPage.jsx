import React from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import TopBar from '../components/layout/TopBar';
import ZombieTable from '../components/dashboard/ZombieTable';
import { useRisks } from '../hooks/useRisks';

const RisksPage = () => {
    const { riskSummary, zombies, anomalies, loading, error, runAnalysis } = useRisks();

    const dist = riskSummary?.distribution || {};

    return (
        <DashboardLayout>
            <TopBar title="Risk Assessment" subtitle="VULNERABILITY SCANNING AND SCORES" />
            <div className="p-8 space-y-6">

                {/* Stats Row */}
                <section className="grid grid-cols-4 gap-6">
                    <div className="bordered-pane border-magenta-gradient border-2 p-6 bg-black">
                        <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-3">Total Assessed</span>
                        <span className="text-4xl font-bold tracking-tighter">{riskSummary?.total_assessed || 0}</span>
                    </div>
                    <div className="bordered-pane border-magenta-gradient border-2 p-6 bg-black">
                        <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-3">High Risk</span>
                        <span className="text-4xl font-bold tracking-tighter text-hot-magenta">{dist.high || 0}</span>
                    </div>
                    <div className="bordered-pane border-green-gradient border-2 p-6 bg-black">
                        <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-3">Medium Risk</span>
                        <span className="text-4xl font-bold tracking-tighter text-yellow-400">{dist.medium || 0}</span>
                    </div>
                    <div className="bordered-pane border-green-gradient border-2 p-6 bg-black">
                        <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-3">Low Risk</span>
                        <span className="text-4xl font-bold tracking-tighter text-emerald-green">{dist.low || 0}</span>
                    </div>
                </section>

                {/* Anomalies + Run Analysis */}
                <section className="bordered-pane border-magenta-gradient border-2 bg-black">
                    <div className="p-6 flex items-center justify-between border-b-2 border-white/10">
                        <div>
                            <h3 className="font-bold text-lg uppercase tracking-widest text-hot-magenta">Detected Anomalies</h3>
                            <p className="text-[10px] text-muted-text uppercase font-bold">Security anomalies across all endpoints</p>
                        </div>
                        <button
                            onClick={() => runAnalysis()}
                            disabled={loading}
                            className="border-2 border-hot-magenta text-hot-magenta bg-black px-6 py-3 text-xs font-bold hover:bg-hot-magenta hover:text-black transition-all uppercase tracking-[0.2em] cursor-pointer disabled:opacity-50"
                        >
                            {loading ? 'Analyzing...' : 'Run Full Analysis'}
                        </button>
                    </div>

                    {error && <div className="p-4 text-hot-magenta text-xs">{error}</div>}

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-white/[0.02] text-[10px] uppercase tracking-widest font-bold text-muted-text">
                                    <th className="px-6 py-4">Type</th>
                                    <th className="px-6 py-4">Endpoint</th>
                                    <th className="px-6 py-4">Severity</th>
                                    <th className="px-6 py-4 text-right">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {anomalies.length > 0 ? anomalies.map((a, i) => (
                                    <tr key={i} className="text-xs font-mono hover:bg-white/[0.02] transition-colors">
                                        <td className="px-6 py-4">
                                            <span className="border border-hot-magenta text-hot-magenta px-2 py-0.5 text-[10px] font-bold uppercase">
                                                {a.anomaly_type || a.type || 'anomaly'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-white">{a.endpoint_id || '—'}</td>
                                        <td className="px-6 py-4">
                                            <span className={`text-[10px] font-bold uppercase ${a.severity === 'HIGH' ? 'text-hot-magenta' : a.severity === 'MEDIUM' ? 'text-yellow-400' : 'text-emerald-green'}`}>
                                                {a.severity || 'MEDIUM'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right text-muted-text max-w-xs truncate">{a.description || a.message || '—'}</td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="4" className="px-6 py-12 text-center text-muted-text">
                                            {loading ? 'Scanning for anomalies...' : 'No anomalies detected. Run analysis to scan.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Zombie APIs Table */}
                <section className="bordered-pane border-magenta-gradient border-2 bg-black">
                    <div className="p-6 border-b-2 border-white/10">
                        <h3 className="font-bold text-lg uppercase tracking-widest text-hot-magenta">Zombie API Detection</h3>
                        <p className="text-[10px] text-muted-text uppercase font-bold">Endpoints inactive for 30+ days</p>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-white/[0.02] text-[10px] uppercase tracking-widest font-bold text-muted-text">
                                    <th className="px-6 py-4">Endpoint</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4 text-right">Last Activity</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {zombies.length > 0 ? zombies.map((z, i) => (
                                    <tr key={i} className="text-xs font-mono hover:bg-white/[0.02] transition-colors">
                                        <td className="px-6 py-4 text-white">{z.path || z.endpoint_id || '—'}</td>
                                        <td className="px-6 py-4">
                                            <span className="flex items-center gap-1.5">
                                                <span className="w-1.5 h-1.5 bg-orange-500"></span>
                                                <span className="text-orange-400 text-[10px] font-bold uppercase">Zombie</span>
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right text-muted-text">{z.last_active || z.last_seen || 'Unknown'}</td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="3" className="px-6 py-12 text-center text-muted-text">
                                            {loading ? 'Scanning...' : 'No zombie APIs detected.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </DashboardLayout>
    );
};

export default RisksPage;
