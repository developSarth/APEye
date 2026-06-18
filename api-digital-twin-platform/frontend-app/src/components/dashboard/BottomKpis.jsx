import React from 'react';

const BottomKpis = ({ stats }) => {
    return (
        <section className="grid grid-cols-4 gap-6 pb-8" data-purpose="bottom-kpis">
            <div className="bordered-pane border-magenta-gradient border-2 p-6 bg-black">
                <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-4">Zombie APIs Detected</span>
                <div className="flex items-baseline gap-3">
                    <span className="text-4xl font-bold tracking-tighter">{stats?.zombies || 0}</span>
                    <span className="text-xs font-bold text-hot-magenta border border-hot-magenta px-2">-2.4%</span>
                </div>
            </div>
            <div className="bordered-pane border-green-gradient border-2 p-6 bg-black">
                <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-4">Avg Latency</span>
                <div className="flex items-baseline gap-3">
                    <span className="text-4xl font-bold tracking-tighter">{stats?.latency || "0ms"}</span>
                    <span className="text-xs font-bold text-emerald-green border border-emerald-green px-2">+5ms</span>
                </div>
            </div>
            <div className="bordered-pane border-green-gradient border-2 p-6 bg-black">
                <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-4">Data Leakage Risk</span>
                <div className="flex items-baseline gap-3">
                    <span className="text-4xl font-bold tracking-tighter">{stats?.leakage_risk || "LOW"}</span>
                    <span className="text-xs font-bold text-emerald-green border border-emerald-green px-2">STABLE</span>
                </div>
            </div>
            <div className="bordered-pane border-magenta-gradient border-2 p-6 bg-black">
                <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-4">Security Anomalies</span>
                <div className="flex items-baseline gap-3">
                    <span className="text-4xl font-bold tracking-tighter">{stats?.anomalies || 0}</span>
                    <span className="text-xs font-bold text-hot-magenta border border-hot-magenta px-2">+1 TODAY</span>
                </div>
            </div>
        </section>
    );
};

export default BottomKpis;
