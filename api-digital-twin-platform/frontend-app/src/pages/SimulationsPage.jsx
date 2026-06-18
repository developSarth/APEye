import React, { useState } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import TopBar from '../components/layout/TopBar';
import { useSimulations } from '../hooks/useSimulations';

const SimulationsPage = () => {
    const { patterns, result, loading, error, runSimulation } = useSimulations();
    const [selectedPattern, setSelectedPattern] = useState('normal');
    const [recordCount, setRecordCount] = useState(100);

    const handleSimulate = () => {
        runSimulation(selectedPattern, recordCount);
    };

    const patternColors = {
        normal: 'border-emerald-green text-emerald-green',
        spike: 'border-yellow-400 text-yellow-400',
        degraded: 'border-orange-400 text-orange-400',
        ddos: 'border-hot-magenta text-hot-magenta',
        zombie: 'border-muted-text text-muted-text',
    };

    return (
        <DashboardLayout>
            <TopBar title="Traffic Simulation" subtitle="DIGITAL TWIN BEHAVIOR TESTING" />
            <div className="p-8 space-y-6">

                {/* Simulation Controls */}
                <section className="bordered-pane border-blue-gradient border-2 bg-black">
                    <div className="p-6 border-b-2 border-white/10">
                        <h3 className="font-bold text-lg uppercase tracking-widest text-white">Simulation Control Plane</h3>
                        <p className="text-[10px] text-muted-text uppercase font-bold">Generate synthetic traffic against the digital twin</p>
                    </div>

                    <div className="p-6 space-y-6">
                        {/* Pattern Selector */}
                        <div>
                            <label className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-3">Traffic Pattern</label>
                            <div className="flex gap-3 flex-wrap">
                                {(patterns.length > 0
                                    ? patterns.map(p => typeof p === 'string' ? p : p.name || p.pattern)
                                    : ['normal', 'spike', 'degraded', 'ddos', 'zombie']
                                ).map((p) => (
                                    <button
                                        key={p}
                                        onClick={() => setSelectedPattern(p)}
                                        className={`border-2 px-6 py-3 text-xs font-bold uppercase tracking-[0.2em] transition-all cursor-pointer ${
                                            selectedPattern === p
                                                ? `${patternColors[p] || 'border-white text-white'} bg-white/5`
                                                : 'border-white/20 text-muted-text hover:border-white/40'
                                        }`}
                                    >
                                        {p}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Record Count */}
                        <div>
                            <label className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-3">Record Count</label>
                            <div className="flex items-center gap-4">
                                <input
                                    type="range"
                                    min="10"
                                    max="1000"
                                    step="10"
                                    value={recordCount}
                                    onChange={(e) => setRecordCount(Number(e.target.value))}
                                    className="flex-grow accent-electric-blue"
                                />
                                <span className="text-2xl font-bold tracking-tighter min-w-[80px] text-right">{recordCount}</span>
                            </div>
                        </div>

                        {/* Run Button */}
                        <button
                            onClick={handleSimulate}
                            disabled={loading}
                            className="w-full border-2 border-electric-blue text-electric-blue bg-black py-4 text-sm font-bold uppercase tracking-[0.2em] hover:bg-electric-blue hover:text-black transition-all cursor-pointer disabled:opacity-50"
                        >
                            {loading ? 'Simulating...' : 'Run Simulation'}
                        </button>

                        {error && <p className="text-hot-magenta text-xs">{error}</p>}
                    </div>
                </section>

                {/* Result */}
                {result && (
                    <section className="bordered-pane border-green-gradient border-2 bg-black">
                        <div className="p-6 border-b-2 border-white/10">
                            <h3 className="font-bold text-lg uppercase tracking-widest text-emerald-green">Simulation Result</h3>
                            <p className="text-[10px] text-muted-text uppercase font-bold">Last run output</p>
                        </div>
                        <div className="p-6">
                            <div className="grid grid-cols-3 gap-6">
                                <div>
                                    <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-2">Pattern</span>
                                    <span className={`text-2xl font-bold uppercase ${patternColors[result.pattern] || 'text-white'}`}>{result.pattern}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-2">Records Generated</span>
                                    <span className="text-2xl font-bold tracking-tighter">{result.records_generated}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-2">Status</span>
                                    <span className="text-2xl font-bold text-emerald-green">Complete</span>
                                </div>
                            </div>
                            <div className="mt-6 border-2 border-emerald-green/30 p-4">
                                <p className="text-xs text-emerald-green font-bold uppercase">{result.message}</p>
                            </div>
                        </div>
                    </section>
                )}

                {/* Pattern Descriptions */}
                <section className="grid grid-cols-5 gap-4">
                    {[
                        { name: 'Normal', desc: 'Baseline traffic matching production patterns', color: 'emerald-green' },
                        { name: 'Spike', desc: 'Sudden 5-10x traffic surge on select endpoints', color: 'yellow-400' },
                        { name: 'Degraded', desc: 'Elevated latency and intermittent failures', color: 'orange-400' },
                        { name: 'DDoS', desc: 'Massive volume attack simulation', color: 'hot-magenta' },
                        { name: 'Zombie', desc: 'Legacy endpoints with minimal activity', color: 'muted-text' },
                    ].map((p) => (
                        <div key={p.name} className={`bordered-pane border-2 p-4 bg-black border-${p.color}/30`}>
                            <h4 className={`text-xs font-bold uppercase tracking-widest text-${p.color} mb-2`}>{p.name}</h4>
                            <p className="text-[10px] text-muted-text leading-relaxed">{p.desc}</p>
                        </div>
                    ))}
                </section>
            </div>
        </DashboardLayout>
    );
};

export default SimulationsPage;
