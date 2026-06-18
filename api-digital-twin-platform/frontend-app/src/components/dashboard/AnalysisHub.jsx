import React, { useState, useEffect } from 'react';
import apiClient from '../../api/client';

const AnalysisHub = ({ score }) => {
    const [anomalies, setAnomalies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [commandInput, setCommandInput] = useState('');

    useEffect(() => {
        const fetchAnomalies = async () => {
            try {
                const res = await apiClient.post('/risk/detect-anomalies');
                setAnomalies(res.data?.results || []);
            } catch {
                setAnomalies([]);
            } finally {
                setLoading(false);
            }
        };
        fetchAnomalies();
    }, []);

    const topAnomaly = anomalies[0] || null;

    return (
        <div className="col-span-3 h-[812px] bordered-pane border-magenta-gradient border-2 flex flex-col bg-black">
            <div className="p-6 border-b-2 border-white/10 shrink-0">
                <h3 className="font-bold text-lg uppercase tracking-widest text-hot-magenta">Analysis Hub</h3>
                <p className="text-[10px] text-muted-text uppercase font-bold">Threat Intelligence Suite</p>
            </div>
            
            <div className="flex-grow overflow-y-auto custom-scrollbar p-6 space-y-10">
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-1 h-4 bg-hot-magenta"></div>
                        <h4 className="text-xs font-bold uppercase tracking-widest text-white">Current Threat Level</h4>
                    </div>
                    
                    <div className="flex flex-col items-center">
                        <div className="relative w-40 h-40">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                                <path className="text-white/10" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4"></path>
                                <path className="text-hot-magenta transition-all duration-1000" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${score || 0}, 100`} strokeLinecap="square" strokeWidth="4"></path>
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-4xl font-bold tracking-tighter text-white">{score || 0}</span>
                                <span className="text-[10px] text-muted-text font-bold">PTS / 100</span>
                            </div>
                        </div>
                        
                        <div className="mt-6 w-full border-2 border-hot-magenta/30 p-4 space-y-2">
                            <div className="text-[10px] font-bold text-hot-magenta uppercase flex items-center gap-2">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path clipRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" fillRule="evenodd"></path></svg>
                                {topAnomaly ? 'Active Threat' : 'Threat Status'}
                            </div>
                            <p className="text-[11px] text-white font-bold leading-tight uppercase">
                                {topAnomaly
                                    ? (topAnomaly.description || topAnomaly.message || `${topAnomaly.anomaly_type || 'ANOMALY'} detected on ${topAnomaly.endpoint_id || 'endpoint'}`)
                                    : (anomalies.length === 0 && !loading) ? 'NO ACTIVE THREATS DETECTED' : 'ANALYZING THREAT LANDSCAPE...'
                                }
                            </p>
                        </div>
                    </div>
                </div>
                
                {/* Anomaly Feed */}
                <div className="space-y-6 pt-4 border-t-2 border-white/10">
                    <div className="flex items-center gap-3">
                        <div className="w-1 h-4 bg-electric-blue"></div>
                        <h4 className="text-xs font-bold uppercase tracking-widest text-white">
                            AI Agent: APEye-X1
                            <span className="text-muted-text ml-2">({anomalies.length} findings)</span>
                        </h4>
                    </div>
                    
                    <div className="space-y-4">
                        {loading ? (
                            <div className="border-2 border-white/20 p-4">
                                <p className="text-[11px] leading-relaxed uppercase font-bold text-muted-text">Scanning for anomalies...</p>
                            </div>
                        ) : anomalies.length > 0 ? anomalies.slice(0, 5).map((a, i) => (
                            <div key={i} className={`border-2 ${i === 0 ? 'border-white' : 'border-white/20'} p-4 ${i > 0 ? 'ml-6' : ''}`}>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 border ${
                                        a.severity === 'HIGH' ? 'text-hot-magenta border-hot-magenta' :
                                        a.severity === 'MEDIUM' ? 'text-yellow-400 border-yellow-400' :
                                        'text-emerald-green border-emerald-green'
                                    }`}>{a.severity || 'INFO'}</span>
                                    <span className="text-[9px] text-muted-text uppercase">{a.anomaly_type || a.type || 'anomaly'}</span>
                                </div>
                                <p className="text-[11px] leading-relaxed uppercase font-bold text-white">
                                    {a.description || a.message || `Anomaly detected on ${a.endpoint_id || 'endpoint'}`}
                                </p>
                            </div>
                        )) : (
                            <div className="border-2 border-emerald-green p-4 bg-emerald-green/5">
                                <p className="text-[11px] leading-relaxed uppercase font-bold text-emerald-green">All clear. No anomalies detected across monitored endpoints.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            
            <div className="p-6 border-t-2 border-white/10 shrink-0">
                <div className="relative">
                    <input
                        className="w-full bg-black border-2 border-white text-white px-4 py-3 text-xs focus:ring-0 focus:border-electric-blue uppercase font-bold placeholder:text-white/30"
                        placeholder="COMMAND LINE..."
                        type="text"
                        value={commandInput}
                        onChange={(e) => setCommandInput(e.target.value)}
                        onKeyDown={async (e) => {
                            if (e.key === 'Enter' && commandInput.trim()) {
                                if (commandInput.toLowerCase().includes('scan') || commandInput.toLowerCase().includes('analyze')) {
                                    setLoading(true);
                                    try {
                                        const res = await apiClient.post('/risk/detect-anomalies');
                                        setAnomalies(res.data?.results || []);
                                    } catch { /* ignore */ }
                                    setLoading(false);
                                }
                                setCommandInput('');
                            }
                        }}
                    />
                    <button
                        className="absolute right-3 top-3.5 text-white hover:text-electric-blue transition-all cursor-pointer"
                        onClick={async () => {
                            if (commandInput.trim()) {
                                setLoading(true);
                                try {
                                    const res = await apiClient.post('/risk/detect-anomalies');
                                    setAnomalies(res.data?.results || []);
                                } catch { /* ignore */ }
                                setLoading(false);
                                setCommandInput('');
                            }
                        }}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M14 5l7 7m0 0l-7 7m7-7H3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AnalysisHub;
