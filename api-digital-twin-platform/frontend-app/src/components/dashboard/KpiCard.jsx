import React from 'react';

const KpiCard = ({ title, value, subtext, subtextColor, strokeColor, chartPoints }) => {
    return (
        <div className="bordered-pane border-white-gradient border-2 p-6 relative group overflow-hidden">
            <div className="flex justify-between items-start relative z-10">
                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-muted-text uppercase tracking-widest">
                        <div className={`w-2 h-2 ${subtextColor.includes('orange') ? 'bg-orange-500' : subtextColor.includes('emerald') ? 'bg-emerald-green' : 'bg-hot-magenta'}`}></div>
                        {title}
                    </div>
                    <div className="text-5xl font-bold tracking-tighter">{value}</div>
                    <div className={`text-[10px] font-bold border px-3 py-1 uppercase inline-block ${subtextColor.includes('emerald') ? 'border-emerald-green text-emerald-green' : subtextColor.includes('orange') ? 'border-orange-500 text-orange-500' : 'border-white/20'}`}>
                        {subtext}
                    </div>
                </div>
                <div className="w-10 h-10 border-2 border-white flex items-center justify-center text-white hover:bg-white hover:text-black transition-all cursor-pointer">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M14 5l7 7m0 0l-7 7m7-7H3" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                    </svg>
                </div>
            </div>
            <div className="mt-8 h-20 w-full relative">
                <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 400 100">
                    <path d={chartPoints} fill="none" stroke={strokeColor} strokeWidth="3"></path>
                </svg>
            </div>
        </div>
    );
};

export default KpiCard;
