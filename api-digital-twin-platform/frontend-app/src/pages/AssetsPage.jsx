import React from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import TopBar from '../components/layout/TopBar';
import { useAssets } from '../hooks/useAssets';

const AssetsPage = () => {
    const { endpoints, services, stats, loading, error, refetch } = useAssets();

    const methodColor = (method) => {
        const colors = {
            GET: 'text-emerald-green border-emerald-green',
            POST: 'text-electric-blue border-electric-blue',
            PUT: 'text-yellow-400 border-yellow-400',
            PATCH: 'text-orange-400 border-orange-400',
            DELETE: 'text-hot-magenta border-hot-magenta',
        };
        return colors[method] || 'text-white border-white';
    };

    return (
        <DashboardLayout>
            <TopBar title="API Assets" subtitle="DISCOVERED ENDPOINTS AND SERVICES" />
            <div className="p-8 space-y-6">

                {/* Stats Row */}
                <section className="grid grid-cols-4 gap-6">
                    <div className="bordered-pane border-blue-gradient border-2 p-6 bg-black">
                        <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-3">Total Endpoints</span>
                        <span className="text-4xl font-bold tracking-tighter">{stats?.total_endpoints || endpoints.length}</span>
                    </div>
                    <div className="bordered-pane border-green-gradient border-2 p-6 bg-black">
                        <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-3">Services</span>
                        <span className="text-4xl font-bold tracking-tighter">{stats?.total_services || (Array.isArray(services) ? services.length : 0)}</span>
                    </div>
                    <div className="bordered-pane border-green-gradient border-2 p-6 bg-black">
                        <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-3">Authenticated</span>
                        <span className="text-4xl font-bold tracking-tighter">{stats?.authenticated || 0}</span>
                    </div>
                    <div className="bordered-pane border-magenta-gradient border-2 p-6 bg-black">
                        <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-3">Unauthenticated</span>
                        <span className="text-4xl font-bold tracking-tighter">{stats?.unauthenticated || 0}</span>
                    </div>
                </section>

                {/* Endpoints Table */}
                <section className="bordered-pane border-blue-gradient border-2 bg-black">
                    <div className="p-6 flex items-center justify-between border-b-2 border-white/10">
                        <div>
                            <h3 className="font-bold text-lg uppercase tracking-widest text-white">Endpoint Inventory</h3>
                            <p className="text-[10px] text-muted-text uppercase font-bold">All discovered API endpoints</p>
                        </div>
                        <button
                            onClick={refetch}
                            className="border-2 border-electric-blue text-electric-blue bg-black px-6 py-3 text-xs font-bold hover:bg-electric-blue hover:text-black transition-all uppercase tracking-[0.2em] cursor-pointer"
                        >
                            Refresh
                        </button>
                    </div>

                    {loading && !endpoints.length ? (
                        <div className="p-12 text-center text-muted-text text-sm">Loading endpoints...</div>
                    ) : error ? (
                        <div className="p-12 text-center text-hot-magenta text-sm">{error}</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-white/[0.02] text-[10px] uppercase tracking-widest font-bold text-muted-text">
                                        <th className="px-6 py-4">Method</th>
                                        <th className="px-6 py-4">Path</th>
                                        <th className="px-6 py-4">Service</th>
                                        <th className="px-6 py-4 text-right">Avg Latency</th>
                                        <th className="px-6 py-4 text-right">Requests (24h)</th>
                                        <th className="px-6 py-4 text-right">Error Rate</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {endpoints.length > 0 ? endpoints.map((ep, i) => (
                                        <tr key={ep.id || i} className="text-xs font-mono hover:bg-white/[0.02] transition-colors">
                                            <td className="px-6 py-4">
                                                <span className={`border px-2 py-0.5 text-[10px] font-bold ${methodColor(ep.method)}`}>
                                                    {ep.method}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-white">{ep.path}</td>
                                            <td className="px-6 py-4 text-muted-text">{ep.host || ep.service || '—'}</td>
                                            <td className="px-6 py-4 text-right text-white">{(ep.avg_response_time_ms || 0).toFixed(1)}ms</td>
                                            <td className="px-6 py-4 text-right text-white">{ep.request_count_24h || 0}</td>
                                            <td className="px-6 py-4 text-right">
                                                <span className={`${(ep.error_rate || 0) > 0.05 ? 'text-hot-magenta' : 'text-emerald-green'}`}>
                                                    {((ep.error_rate || 0) * 100).toFixed(1)}%
                                                </span>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan="6" className="px-6 py-12 text-center text-muted-text">
                                                No endpoints discovered yet. Run a traffic scan or gateway discovery first.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </DashboardLayout>
    );
};

export default AssetsPage;
