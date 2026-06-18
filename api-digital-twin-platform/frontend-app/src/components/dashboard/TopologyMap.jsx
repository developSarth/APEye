import React, { useState, useEffect } from 'react';
import apiClient from '../../api/client';

const TopologyMap = () => {
    const [topology, setTopology] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTopology = async () => {
            try {
                const res = await apiClient.get('/discovery/topology');
                setTopology(res.data);
            } catch {
                setTopology(null);
            } finally {
                setLoading(false);
            }
        };
        fetchTopology();
    }, []);

    const nodes = topology?.nodes || [];
    const edges = topology?.edges || topology?.connections || [];
    const stats = topology?.stats || {};

    // Group nodes by host to derive service-level topology
    const serviceMap = {};
    nodes.forEach((n) => {
        const host = n.host || n.service || 'unknown';
        if (!serviceMap[host]) {
            serviceMap[host] = { host, endpoint_count: 0, endpoints: [], avg_error_rate: 0 };
        }
        serviceMap[host].endpoint_count += 1;
        serviceMap[host].endpoints.push(n);
        if (n.error_rate) serviceMap[host].avg_error_rate = Math.max(serviceMap[host].avg_error_rate, n.error_rate);
    });
    const services = Object.values(serviceMap);

    // Generate node positions for services
    const nodePositions = services.map((svc, i) => {
        const cols = 3;
        const row = Math.floor(i / cols);
        const col = i % cols;
        const x = 15 + col * 30 + (row % 2 === 1 ? 15 : 0);
        const y = 15 + row * 25;
        return { ...svc, x: `${Math.min(x, 85)}%`, y: `${Math.min(y, 85)}%` };
    });

    return (
        <div className="col-span-9 bordered-pane border-blue-gradient border-2 flex flex-col bg-black">
            <div className="p-6 flex items-center justify-between border-b-2 border-white/10">
                <div>
                    <h3 className="font-bold text-lg uppercase tracking-widest text-white">Traffic Topology Map</h3>
                    <p className="text-[10px] text-muted-text uppercase font-bold">
                        {loading ? 'Loading...' : `${stats.total_services || services.length} services — ${stats.total_endpoints || 0} endpoints`}
                    </p>
                </div>
                <button
                    onClick={() => { setLoading(true); apiClient.get('/discovery/topology').then(r => { setTopology(r.data); setLoading(false); }).catch(() => setLoading(false)); }}
                    className="border-2 border-electric-blue text-electric-blue bg-black px-6 py-3 text-xs font-bold hover:bg-electric-blue hover:text-black transition-all uppercase tracking-[0.2em] cursor-pointer text-white"
                >
                    Refresh Topology
                </button>
            </div>
            
            <div className="relative flex-grow h-[600px] p-8 overflow-hidden bg-black" style={{ backgroundImage: "url('https://www.transparenttextures.com/patterns/carbon-fibre.png')" }}>
                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: "linear-gradient(#4F6EF7 1px, transparent 1px), linear-gradient(90deg, #4F6EF7 1px, transparent 1px)", backgroundSize: "40px 40px" }}></div>
                
                {/* Connection Lines */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
                    {edges.length > 0 ? edges.map((conn, i) => {
                        const from = nodePositions.find(n => n.host === conn.from || n.service_name === conn.from);
                        const to = nodePositions.find(n => n.host === conn.to || n.service_name === conn.to);
                        if (!from || !to) return null;
                        return <line key={i} stroke="#4F6EF7" strokeWidth="2" x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
                    }) : nodePositions.length > 1 && nodePositions.slice(0, -1).map((node, i) => (
                        <line key={i} stroke="#4F6EF7" strokeDasharray="10,5" strokeWidth="2"
                            x1={node.x} y1={node.y}
                            x2={nodePositions[i + 1].x} y2={nodePositions[i + 1].y}
                        />
                    ))}
                </svg>

                {/* Service Nodes */}
                {nodePositions.length > 0 ? nodePositions.map((svc, i) => {
                    const endpointCount = svc.endpoint_count || svc.endpoints?.length || 0;
                    const hasErrors = (svc.avg_error_rate || 0) > 0.05;
                    const nodeColor = hasErrors ? 'bg-hot-magenta' : 'bg-emerald-green';
                    const nodeSize = endpointCount > 3 ? 'w-8 h-8 border-4' : endpointCount > 1 ? 'w-6 h-6 border-2' : 'w-4 h-4 border-2';
                    
                    return (
                        <div key={i} className="absolute group" style={{ left: svc.x, top: svc.y, transform: 'translate(-50%, -50%)' }}>
                            <div className={`${nodeColor} ${nodeSize} border-white ${hasErrors ? 'pulse-magenta' : ''}`}></div>
                            <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-black border border-white/20 px-3 py-2 whitespace-nowrap z-20">
                                <span className="text-[10px] font-bold text-white uppercase block">{svc.host || svc.service_name || `service-${i}`}</span>
                                <span className="text-[9px] text-muted-text block">{endpointCount} endpoints</span>
                            </div>
                        </div>
                    );
                }) : (
                    <>
                        <div className="absolute top-[20%] left-[15%] w-4 h-4 bg-emerald-green border-2 border-white"></div>
                        <div className="absolute top-[45%] left-[30%] w-6 h-6 bg-emerald-green border-2 border-white"></div>
                        <div className="absolute top-[35%] left-[65%] w-8 h-8 bg-hot-magenta border-4 border-white pulse-magenta"></div>
                        <div className="absolute top-[75%] left-[55%] w-5 h-5 bg-emerald-green border-2 border-white"></div>
                        <div className="absolute top-[15%] left-[85%] w-4 h-4 bg-electric-blue border-2 border-white"></div>
                        <div className="absolute top-[85%] left-[70%] w-5 h-5 bg-electric-blue border-2 border-white"></div>
                    </>
                )}
                
                <div className="absolute bottom-10 right-10 flex flex-col gap-4 border-2 border-white/20 p-6 bg-black z-10">
                    <div className="flex items-center gap-3"><div className="w-3 h-3 bg-emerald-green"></div><span className="text-[10px] text-white font-bold uppercase tracking-widest">Healthy Node</span></div>
                    <div className="flex items-center gap-3"><div className="w-3 h-3 bg-hot-magenta"></div><span className="text-[10px] text-hot-magenta font-bold uppercase tracking-widest">Critical Alert</span></div>
                    <div className="flex items-center gap-3"><div className="w-3 h-3 bg-electric-blue"></div><span className="text-[10px] text-electric-blue font-bold uppercase tracking-widest">Active Proxy</span></div>
                </div>
            </div>
            
            <div className="p-8 flex items-center justify-between border-t-2 border-white/10">
                <div className="flex items-center gap-12">
                    <div>
                        <span className="block text-[10px] text-muted-text font-bold uppercase mb-2">Total Endpoints</span>
                        <div className="flex items-baseline gap-3">
                            <span className="text-3xl font-bold tracking-tighter text-white">{stats.total_endpoints || 0}</span>
                        </div>
                    </div>
                    <div className="h-12 w-px bg-white/20"></div>
                    <div>
                        <span className="block text-[10px] text-muted-text font-bold uppercase mb-2">Services</span>
                        <div className="flex items-baseline gap-3">
                            <span className="text-3xl font-bold tracking-tighter text-white">{stats.total_services || services.length}</span>
                            <span className="text-xs font-bold text-emerald-green border border-emerald-green px-2">LIVE</span>
                        </div>
                    </div>
                </div>
                <div className="flex gap-4">
                    <button
                        onClick={() => { setLoading(true); apiClient.get('/discovery/topology').then(r => { setTopology(r.data); setLoading(false); }).catch(() => setLoading(false)); }}
                        className="w-12 h-12 border-2 border-white flex items-center justify-center text-white hover:bg-white hover:text-black transition-all cursor-pointer"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TopologyMap;
