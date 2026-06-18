import React from 'react';

const TopBar = ({ title, subtitle }) => {
    return (
        <header className="h-20 flex-shrink-0 flex items-center justify-between px-8 bordered-pane border-blue-gradient border-b-2" data-purpose="top-bar">
            <div>
                <h2 className="text-2xl font-bold uppercase tracking-tighter">{title}</h2>
                <p className="text-[10px] text-muted-text font-bold">{subtitle}</p>
            </div>
            <div className="flex items-center gap-8">
                <div className="flex items-center gap-2 border-2 border-emerald-green px-4 py-1">
                    <div className="w-2 h-2 bg-emerald-green"></div>
                    <span className="text-[10px] font-bold text-emerald-green uppercase tracking-widest">System Healthy</span>
                </div>
                <button className="relative text-white border-2 border-white/20 p-2 hover:border-white transition-all">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                    </svg>
                    <span className="absolute -top-2 -right-2 w-5 h-5 bg-hot-magenta border-2 border-white text-[9px] text-white flex items-center justify-center font-bold">2</span>
                </button>
                <div className="w-10 h-10 border-2 border-white flex items-center justify-center overflow-hidden">
                    <img alt="User Avatar" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCm4QK1bamFCNA9RXXgqWHxMecBOX4BxBZ61qjsMyYGWtQeoz6RQXx0TJSHJkhrSnBs2YBAkl64XD_Uho4f_-Tjz6Pswtc8ae2LpaMsORbFKHY-zfMRcsrYntd98yqYrreZLuq2kCEh0vX3jXjzFT_vfNn97n_bNZ6vI5IsOHinqeKX-bnVijSF687sBddqPLSyz1b5qkX87QBxKm_ll6gxnNrTpJ7eo5GwM_cQZcAjnCTbkBC97H6APhOrg3qK5RGWdyKZXOlpTbTs" />
                </div>
            </div>
        </header>
    );
};

export default TopBar;
