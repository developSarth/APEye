import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import TopBar from '../components/layout/TopBar';
import KpiCard from '../components/dashboard/KpiCard';
import TopologyMap from '../components/dashboard/TopologyMap';
import AnalysisHub from '../components/dashboard/AnalysisHub';
import BottomKpis from '../components/dashboard/BottomKpis';
import { useDashboard } from '../hooks/useDashboard';
import { useRepoAnalysis } from '../hooks/useRepoAnalysis';

const DashboardPage = () => {
    const { data: dashboardData, loading, error, refetch } = useDashboard();
    const { fetchResults, result: repoData } = useRepoAnalysis();

    useEffect(() => {
        fetchResults();
    }, []);

    if (loading && !dashboardData) {
        return (
            <DashboardLayout>
                <TopBar title="Security Overview" subtitle="LOADING DATA..." />
                <div className="flex h-full items-center justify-center text-white">Loading Digital Twin Data...</div>
            </DashboardLayout>
        );
    }
    
    if (error) {
        return (
            <DashboardLayout>
                <TopBar title="Security Overview" subtitle="ERROR LOADING DATA" />
                <div className="flex flex-col h-full items-center justify-center text-hot-magenta">
                    <p>{error}</p>
                    <button onClick={refetch} className="mt-4 px-4 py-2 border border-hot-magenta">Retry</button>
                </div>
            </DashboardLayout>
        );
    }

    const ri = repoData?.repo_info;
    const langs = repoData?.language_breakdown || [];

    return (
        <DashboardLayout>
            <TopBar title="Security Overview" subtitle="REAL-TIME API TRAFFIC AND RISK MONITORING" />
            
            <div className="p-8 space-y-6">
                {/* Status Bar */}
                <section data-purpose="status-bar">
                    <div className="bordered-pane border-white-gradient border-2 p-3 px-6 flex items-center justify-between">
                        <div className="flex items-center gap-6">
                            <div className="flex items-center gap-2 text-white">
                                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.43.372.823 1.102.823 2.222 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"></path></svg>
                                <span className="text-xs font-bold uppercase">Source: <span className="text-electric-blue">{ri?.full_name || 'apeye-io/production-main'}</span></span>
                            </div>
                            <div className="h-6 w-px bg-white/20"></div>
                            <div className="flex items-center gap-2 text-white">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path></svg>
                                <span className="text-xs font-bold uppercase text-white">{ri?.default_branch || 'main'} branch</span>
                            </div>
                        </div>
                        <div className="border-2 border-emerald-green px-3 py-0.5 text-[10px] font-bold text-emerald-green uppercase tracking-[0.2em]">
                            CONNECTED
                        </div>
                    </div>
                </section>

                {/* Repo Analysis Section */}
                {repoData && (
                    <section className="bordered-pane border-blue-gradient border-2 bg-black" data-purpose="repo-analysis">
                        <div className="p-6 border-b-2 border-white/10">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="font-bold text-lg uppercase tracking-widest text-white flex items-center gap-3">
                                        <svg className="w-5 h-5 text-electric-blue" fill="currentColor" viewBox="0 0 24 24"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.43.372.823 1.102.823 2.222 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"></path></svg>
                                        {ri?.name || 'Repository Analysis'}
                                    </h3>
                                    <p className="text-[10px] text-muted-text uppercase font-bold mt-1">{ri?.description || 'Analysis of connected repository'}</p>
                                </div>
                                <a href={ri?.url} target="_blank" rel="noopener noreferrer" className="border-2 border-electric-blue text-electric-blue bg-black px-6 py-3 text-xs font-bold hover:bg-electric-blue hover:text-black transition-all uppercase tracking-[0.2em] cursor-pointer">
                                    View on GitHub
                                </a>
                            </div>
                        </div>

                        <div className="p-6">
                            {/* Repo Stats */}
                            <div className="grid grid-cols-5 gap-4 mb-6">
                                <div className="border-2 border-white/10 p-4">
                                    <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-1">Files</span>
                                    <span className="text-2xl font-bold tracking-tighter">{repoData.file_count || 0}</span>
                                </div>
                                <div className="border-2 border-white/10 p-4">
                                    <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-1">Directories</span>
                                    <span className="text-2xl font-bold tracking-tighter">{repoData.folder_count || 0}</span>
                                </div>
                                <div className="border-2 border-white/10 p-4">
                                    <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-1">Stars</span>
                                    <span className="text-2xl font-bold tracking-tighter">{ri?.stars || 0}</span>
                                </div>
                                <div className="border-2 border-white/10 p-4">
                                    <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-1">Forks</span>
                                    <span className="text-2xl font-bold tracking-tighter">{ri?.forks || 0}</span>
                                </div>
                                <div className="border-2 border-white/10 p-4">
                                    <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-1">Open Issues</span>
                                    <span className="text-2xl font-bold tracking-tighter">{ri?.open_issues || 0}</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-12 gap-6">
                                {/* Language Breakdown */}
                                <div className="col-span-5 space-y-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-1 h-4 bg-electric-blue"></div>
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-white">Languages</h4>
                                    </div>
                                    {/* Language bar */}
                                    <div className="flex h-3 overflow-hidden gap-0.5">
                                        {langs.map((l, i) => {
                                            const colors = ['bg-electric-blue', 'bg-emerald-green', 'bg-hot-magenta', 'bg-yellow-400', 'bg-orange-400', 'bg-purple-400', 'bg-cyan-400'];
                                            return (
                                                <div key={l.name} className={`${colors[i % colors.length]} transition-all`}
                                                    style={{ width: `${l.percentage}%` }}
                                                    title={`${l.name}: ${l.percentage}%`}
                                                ></div>
                                            );
                                        })}
                                    </div>
                                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                                        {langs.slice(0, 6).map((l, i) => {
                                            const dots = ['bg-electric-blue', 'bg-emerald-green', 'bg-hot-magenta', 'bg-yellow-400', 'bg-orange-400', 'bg-purple-400'];
                                            return (
                                                <div key={l.name} className="flex items-center gap-1.5">
                                                    <div className={`w-2 h-2 ${dots[i % dots.length]}`}></div>
                                                    <span className="text-[10px] font-bold text-white uppercase">{l.name}</span>
                                                    <span className="text-[10px] text-muted-text">{l.percentage}%</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Dependencies */}
                                <div className="col-span-3 space-y-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-1 h-4 bg-emerald-green"></div>
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-white">Dependencies</h4>
                                    </div>
                                    <div className="max-h-[120px] overflow-y-auto custom-scrollbar space-y-1">
                                        {repoData.dependencies?.length > 0 ? repoData.dependencies.map((d, i) => (
                                            <div key={i}>
                                                <span className="text-[9px] text-muted-text block uppercase font-bold mb-1">{d.file}</span>
                                                <div className="flex flex-wrap gap-1">
                                                    {d.packages.slice(0, 8).map((pkg, j) => (
                                                        <span key={j} className="text-[9px] px-1.5 py-0.5 border border-white/10 text-white">{pkg}</span>
                                                    ))}
                                                    {d.packages.length > 8 && <span className="text-[9px] text-muted-text">+{d.packages.length - 8} more</span>}
                                                </div>
                                            </div>
                                        )) : (
                                            <span className="text-[10px] text-muted-text">No dependency files found</span>
                                        )}
                                    </div>
                                </div>

                                {/* Key Modules */}
                                <div className="col-span-4 space-y-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-1 h-4 bg-hot-magenta"></div>
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-white">Key Modules</h4>
                                    </div>
                                    <div className="max-h-[120px] overflow-y-auto custom-scrollbar space-y-1">
                                        {Object.entries(repoData.key_modules || {}).map(([cat, files]) => (
                                            files.length > 0 && (
                                                <div key={cat} className="flex items-start gap-2">
                                                    <span className={`text-[9px] font-bold uppercase px-1 py-0.5 border ${cat === 'routes' ? 'text-electric-blue border-electric-blue' : cat === 'models' ? 'text-emerald-green border-emerald-green' : cat === 'tests' ? 'text-yellow-400 border-yellow-400' : 'text-muted-text border-white/20'} min-w-[50px] text-center`}>{cat}</span>
                                                    <span className="text-[10px] text-white">{files.length} files</span>
                                                </div>
                                            )
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Insights */}
                            {repoData.insights?.length > 0 && (
                                <div className="mt-6 border-t-2 border-white/10 pt-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <div className="w-1 h-4 bg-yellow-400"></div>
                                        <h4 className="text-xs font-bold uppercase tracking-widest text-white">Analysis Insights</h4>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        {repoData.insights.map((insight, i) => (
                                            <div key={i} className="flex items-center gap-2">
                                                <span className="text-emerald-green text-xs">▸</span>
                                                <span className="text-[11px] text-white/80">{insight}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {/* KPI Cards */}
                <section className="grid grid-cols-3 gap-6" data-purpose="asset-cards">
                    <KpiCard 
                        title="API Risk Score" 
                        value={dashboardData?.risk_score || 0} 
                        subtext="MEDIUM RISK" 
                        subtextColor="orange-500" 
                        strokeColor="#4F6EF7" 
                        chartPoints="M0 80 Q 50 20, 100 70 T 200 50 T 300 80 T 400 40"
                    />
                    <KpiCard 
                        title="Endpoints Monitored" 
                        value={dashboardData?.endpoints || 0} 
                        subtext="272 SAFE / 12 EXPOSED" 
                        subtextColor="white" 
                        strokeColor="#22C55E" 
                        chartPoints="M0 50 Q 100 30, 200 60 T 400 40"
                    />
                    <KpiCard 
                        title="Events Per Second" 
                        value={dashboardData?.events_per_sec || 0} 
                        subtext="+12.4% VS LAST HOUR" 
                        subtextColor="emerald-green" 
                        strokeColor="#FF2D78" 
                        chartPoints="M0 70 L 40 60 L 80 85 L 120 40 L 160 55 L 200 30 L 240 70 L 280 45 L 320 60 L 360 20 L 400 50"
                    />
                </section>

                {/* Main Analytics: Topology + Analysis Hub */}
                <section className="grid grid-cols-12 gap-6" data-purpose="main-analytics">
                    <TopologyMap />
                    <AnalysisHub score={dashboardData?.risk_score} />
                </section>

                {/* Bottom KPIs */}
                <BottomKpis stats={dashboardData?.bottom_stats} />
            </div>
        </DashboardLayout>
    );
};

export default DashboardPage;
