import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Sidebar = () => {
    const location = useLocation();
    
    const isActive = (path) => location.pathname === path;

    return (
        <aside className="w-[260px] flex-shrink-0 flex flex-col bordered-pane border-blue-gradient border-r-2 p-6" data-purpose="sidebar">
            <div className="flex items-center gap-3 mb-10 px-2 cursor-pointer" onClick={() => window.location.href="/"}>
                <div className="w-10 h-10 border-2 border-white flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                    </svg>
                </div>
                <div>
                    <h1 className="font-bold text-xl leading-none tracking-tighter">APEye</h1>
                    <span className="text-[10px] text-electric-blue font-bold tracking-widest uppercase">Security Engine</span>
                </div>
            </div>
            <nav className="flex-grow space-y-4">
                <Link to="/dashboard" className={`flex items-center gap-3 px-4 py-3 border-2 ${isActive('/dashboard') ? 'border-white bg-black text-white' : 'border-transparent text-muted-text hover:text-white hover:border-white/20'} text-sm font-bold uppercase tracking-widest transition-all`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                    Dashboard
                </Link>
                <Link to="/assets" className={`flex items-center gap-3 px-4 py-3 border-2 ${isActive('/assets') ? 'border-white' : 'border-transparent text-muted-text hover:text-white hover:border-white/20'} transition-all text-sm font-bold uppercase tracking-widest`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                    Assets
                </Link>
                <Link to="/risks" className={`flex items-center justify-between px-4 py-3 border-2 ${isActive('/risks') ? 'border-hot-magenta text-white' : 'border-transparent text-muted-text hover:text-white hover:border-hot-magenta'} transition-all text-sm font-bold uppercase tracking-widest group`}>
                    <div className="flex items-center gap-3">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                        Risks
                    </div>
                    {isActive('/risks') && <div className="w-2 h-2 bg-hot-magenta"></div>}
                </Link>
                <Link to="/zombie-scan" className={`flex items-center justify-between px-4 py-3 border-2 ${isActive('/zombie-scan') ? 'border-hot-magenta text-white' : 'border-transparent text-muted-text hover:text-white hover:border-hot-magenta/60'} transition-all text-sm font-bold uppercase tracking-widest group`}>
                    <div className="flex items-center gap-3">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                        Zombie Scan
                    </div>
                    {isActive('/zombie-scan') && <div className="w-2 h-2 bg-hot-magenta animate-pulse"></div>}
                </Link>
                <Link to="/simulations" className={`flex items-center gap-3 px-4 py-3 border-2 ${isActive('/simulations') ? 'border-white text-white' : 'border-transparent text-muted-text hover:text-white hover:border-white/20'} transition-all text-sm font-bold uppercase tracking-widest`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path><path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                    Simulations
                </Link>
                <Link to="/settings" className={`flex items-center gap-3 px-4 py-3 border-2 ${isActive('/settings') ? 'border-white text-white' : 'border-transparent text-muted-text hover:text-white hover:border-white/20'} transition-all text-sm font-bold uppercase tracking-widest`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                    Settings
                </Link>
            </nav>
            <div className="mt-auto bordered-pane border-blue-gradient border-2 p-4 space-y-4">
                <div className="flex justify-between items-end">
                    <span className="text-[10px] text-white font-bold uppercase">PRO Usage</span>
                    <span className="text-xs text-electric-blue">84%</span>
                </div>
                <div className="w-full border border-white/10 h-3 bg-black">
                    <div className="bg-electric-blue h-full w-[84%]"></div>
                </div>
                <button className="w-full py-2 bg-black border-2 border-white text-white text-[10px] font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-all">
                    Upgrade Plan
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
