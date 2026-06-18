import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import TopBar from '../components/layout/TopBar';
import { useZombieScan } from '../hooks/useZombieScan';

const RISK_COLORS = {
    CRITICAL: { bg: 'bg-red-500/20', border: 'border-red-500', text: 'text-red-400' },
    HIGH: { bg: 'bg-orange-500/20', border: 'border-orange-500', text: 'text-orange-400' },
    MEDIUM: { bg: 'bg-yellow-500/20', border: 'border-yellow-500', text: 'text-yellow-400' },
    LOW: { bg: 'bg-emerald-green/20', border: 'border-emerald-green', text: 'text-emerald-green' },
    INFO: { bg: 'bg-electric-blue/20', border: 'border-electric-blue', text: 'text-electric-blue' },
};

const RiskBadge = ({ level }) => {
    const colors = RISK_COLORS[level] || RISK_COLORS.INFO;
    return (
        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest border ${colors.border} ${colors.bg} ${colors.text}`}>
            {level}
        </span>
    );
};

const ZombieScanPage = () => {
    const { scan, fetchResults, clearResults, loading, error, result } = useZombieScan();
    const [repoUrl, setRepoUrl] = useState('');
    const [branch, setBranch] = useState('');
    const [expandedRow, setExpandedRow] = useState(null);
    const [sortField, setSortField] = useState('risk_score');
    const [sortAsc, setSortAsc] = useState(false);

    useEffect(() => { fetchResults(); }, []);

    const handleScan = async (e) => {
        e.preventDefault();
        if (!repoUrl.trim()) return;
        await scan(repoUrl.trim(), branch.trim() || null);
    };

    const handleSort = (field) => {
        if (sortField === field) {
            setSortAsc(!sortAsc);
        } else {
            setSortField(field);
            setSortAsc(false);
        }
    };

    const sortedZombies = result?.zombies
        ? [...result.zombies].sort((a, b) => {
            const aVal = a[sortField] ?? 0;
            const bVal = b[sortField] ?? 0;
            if (typeof aVal === 'string') return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
            return sortAsc ? aVal - bVal : bVal - aVal;
        })
        : [];

    const avgScore = result?.zombies?.length
        ? (result.zombies.reduce((s, z) => s + z.risk_score, 0) / result.zombies.length)
        : 0;

    return (
        <DashboardLayout>
            <TopBar title="Zombie API Scanner" subtitle="DETECT UNUSED API ENDPOINTS IN GITHUB REPOSITORIES" />

            <div className="p-8 space-y-6">
                {/* Scan Form */}
                <section className="bordered-pane border-blue-gradient border-2 p-6" data-purpose="scan-form">
                    <form onSubmit={handleScan} className="flex items-end gap-4">
                        <div className="flex-grow">
                            <label className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-2">GitHub Repository URL</label>
                            <input
                                id="repo-url-input"
                                type="text"
                                value={repoUrl}
                                onChange={(e) => setRepoUrl(e.target.value)}
                                placeholder="https://github.com/owner/repo"
                                className="w-full bg-black border-2 border-white/20 text-white px-4 py-3 text-sm font-mono focus:border-electric-blue focus:outline-none transition-colors placeholder:text-white/30"
                            />
                        </div>
                        <div className="w-48">
                            <label className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-2">Branch</label>
                            <input
                                id="branch-input"
                                type="text"
                                value={branch}
                                onChange={(e) => setBranch(e.target.value)}
                                placeholder="main"
                                className="w-full bg-black border-2 border-white/20 text-white px-4 py-3 text-sm font-mono focus:border-electric-blue focus:outline-none transition-colors placeholder:text-white/30"
                            />
                        </div>
                        <button
                            id="scan-button"
                            type="submit"
                            disabled={loading || !repoUrl.trim()}
                            className={`px-8 py-3 border-2 text-sm font-bold uppercase tracking-widest transition-all min-w-[140px] ${
                                loading
                                    ? 'border-white/30 text-white/30 cursor-wait'
                                    : 'border-hot-magenta text-hot-magenta hover:bg-hot-magenta hover:text-black cursor-pointer'
                            }`}
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    Scanning…
                                </span>
                            ) : 'Scan'}
                        </button>
                    </form>
                    {error && (
                        <div className="mt-4 border-2 border-red-500 bg-red-500/10 p-3 text-red-400 text-xs font-bold uppercase tracking-widest">
                            ⚠ {error}
                        </div>
                    )}
                </section>

                {/* Results */}
                {result && (
                    <>
                        {/* Summary Cards */}
                        <section className="grid grid-cols-5 gap-4" data-purpose="summary-cards">
                            <div className="bordered-pane border-blue-gradient border-2 p-5">
                                <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-1">Source Files</span>
                                <span className="text-3xl font-bold tracking-tighter">{result.source_files_analyzed}</span>
                            </div>
                            <div className="bordered-pane border-blue-gradient border-2 p-5">
                                <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-1">Endpoints Found</span>
                                <span className="text-3xl font-bold tracking-tighter text-electric-blue">{result.total_endpoints_found}</span>
                            </div>
                            <div className="bordered-pane border-blue-gradient border-2 p-5">
                                <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-1">Zombies Detected</span>
                                <span className="text-3xl font-bold tracking-tighter text-hot-magenta">{result.zombie_count}</span>
                            </div>
                            <div className="bordered-pane border-blue-gradient border-2 p-5">
                                <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-1">Avg Risk Score</span>
                                <span className="text-3xl font-bold tracking-tighter text-yellow-400">{avgScore.toFixed(2)}</span>
                            </div>
                            <div className="bordered-pane border-blue-gradient border-2 p-5">
                                <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-1">Scan Duration</span>
                                <span className="text-3xl font-bold tracking-tighter text-emerald-green">{result.scan_duration_seconds}s</span>
                            </div>
                        </section>

                        {/* Risk Distribution */}
                        {result.risk_distribution && (
                            <section className="bordered-pane border-blue-gradient border-2 p-6" data-purpose="risk-distribution">
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="w-1 h-4 bg-hot-magenta"></div>
                                    <h3 className="text-xs font-bold uppercase tracking-widest text-white">Risk Distribution</h3>
                                </div>
                                <div className="flex gap-4">
                                    {Object.entries(result.risk_distribution).map(([level, count]) => {
                                        const colors = RISK_COLORS[level] || RISK_COLORS.INFO;
                                        return (
                                            <div key={level} className={`flex-1 border-2 ${colors.border} p-4 text-center`}>
                                                <span className={`text-2xl font-bold tracking-tighter ${colors.text}`}>{count}</span>
                                                <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mt-1">{level}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        {/* Graph Summary */}
                        <section className="bordered-pane border-blue-gradient border-2 p-6" data-purpose="graph-summary">
                            <div className="flex items-center gap-2 mb-4">
                                <div className="w-1 h-4 bg-electric-blue"></div>
                                <h3 className="text-xs font-bold uppercase tracking-widest text-white">Call Graph</h3>
                            </div>
                            <div className="flex gap-6 items-center">
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] text-muted-text font-bold uppercase">Nodes:</span>
                                    <span className="text-white font-bold">{result.graph_summary?.nodes || 0}</span>
                                </div>
                                <div className="h-4 w-px bg-white/20"></div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] text-muted-text font-bold uppercase">Edges:</span>
                                    <span className="text-white font-bold">{result.graph_summary?.edges || 0}</span>
                                </div>
                                <div className="h-4 w-px bg-white/20"></div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] text-muted-text font-bold uppercase">Test Files:</span>
                                    <span className="text-white font-bold">{result.test_files_found || 0}</span>
                                </div>
                                <div className="h-4 w-px bg-white/20"></div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] text-muted-text font-bold uppercase">Repo:</span>
                                    <span className="text-electric-blue font-bold text-sm">{result.repo}</span>
                                    <span className="text-muted-text text-xs">@ {result.branch}</span>
                                </div>
                            </div>
                        </section>

                        {/* Zombie Table */}
                        {sortedZombies.length > 0 && (
                            <section className="bordered-pane border-blue-gradient border-2" data-purpose="zombie-table">
                                <div className="p-6 border-b-2 border-white/10">
                                    <div className="flex items-center gap-2">
                                        <div className="w-1 h-4 bg-hot-magenta"></div>
                                        <h3 className="text-xs font-bold uppercase tracking-widest text-white">
                                            Zombie Endpoints ({sortedZombies.length})
                                        </h3>
                                    </div>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b-2 border-white/10">
                                                {[
                                                    { key: 'endpoint', label: 'Endpoint' },
                                                    { key: 'risk_score', label: 'Risk Score' },
                                                    { key: 'risk_level', label: 'Risk Level' },
                                                    { key: 'staleness_days', label: 'Staleness' },
                                                    { key: 'blast_radius', label: 'Blast Radius' },
                                                    { key: 'file_path', label: 'File' },
                                                ].map(col => (
                                                    <th
                                                        key={col.key}
                                                        onClick={() => handleSort(col.key)}
                                                        className="px-6 py-3 text-left text-[10px] text-muted-text font-bold uppercase tracking-widest cursor-pointer hover:text-white transition-colors"
                                                    >
                                                        {col.label} {sortField === col.key && (sortAsc ? '▲' : '▼')}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {sortedZombies.map((zombie, idx) => (
                                                <React.Fragment key={idx}>
                                                    <tr
                                                        onClick={() => setExpandedRow(expandedRow === idx ? null : idx)}
                                                        className="border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors"
                                                    >
                                                        <td className="px-6 py-4 text-sm font-mono text-white">{zombie.endpoint}</td>
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-16 h-1.5 bg-white/10 overflow-hidden">
                                                                    <div
                                                                        className={`h-full ${zombie.risk_score >= 0.8 ? 'bg-red-500' : zombie.risk_score >= 0.6 ? 'bg-orange-500' : zombie.risk_score >= 0.4 ? 'bg-yellow-500' : 'bg-emerald-green'}`}
                                                                        style={{ width: `${zombie.risk_score * 100}%` }}
                                                                    ></div>
                                                                </div>
                                                                <span className="text-xs font-bold text-white">{zombie.risk_score.toFixed(2)}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4"><RiskBadge level={zombie.risk_level} /></td>
                                                        <td className="px-6 py-4 text-xs text-white">{zombie.staleness_days}d</td>
                                                        <td className="px-6 py-4 text-xs text-white">{zombie.blast_radius}</td>
                                                        <td className="px-6 py-4 text-xs text-muted-text font-mono truncate max-w-[200px]" title={zombie.file_path}>
                                                            {zombie.file_path}:{zombie.line_number}
                                                        </td>
                                                    </tr>
                                                    {expandedRow === idx && (
                                                        <tr className="border-b border-white/5">
                                                            <td colSpan={6} className="px-6 py-4 bg-white/[0.02]">
                                                                <div className="grid grid-cols-3 gap-6">
                                                                    <div>
                                                                        <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-2">Features</span>
                                                                        <div className="space-y-1.5">
                                                                            <div className="flex justify-between text-xs">
                                                                                <span className="text-muted-text">Auth Required</span>
                                                                                <span className={zombie.has_auth ? 'text-emerald-green' : 'text-red-400'}>{zombie.has_auth ? 'Yes' : 'No'}</span>
                                                                            </div>
                                                                            <div className="flex justify-between text-xs">
                                                                                <span className="text-muted-text">Data Sensitivity</span>
                                                                                <span className="text-white">{(zombie.data_sensitivity * 100).toFixed(0)}%</span>
                                                                            </div>
                                                                            <div className="flex justify-between text-xs">
                                                                                <span className="text-muted-text">Method Risk</span>
                                                                                <span className="text-white">{(zombie.http_method_risk * 100).toFixed(0)}%</span>
                                                                            </div>
                                                                            <div className="flex justify-between text-xs">
                                                                                <span className="text-muted-text">Test Coverage</span>
                                                                                <span className={zombie.test_coverage ? 'text-emerald-green' : 'text-red-400'}>{zombie.test_coverage ? 'Covered' : 'None'}</span>
                                                                            </div>
                                                                            <div className="flex justify-between text-xs">
                                                                                <span className="text-muted-text">Framework</span>
                                                                                <span className="text-electric-blue">{zombie.framework}</span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <div className="col-span-2">
                                                                        <span className="text-[10px] text-muted-text font-bold uppercase tracking-widest block mb-2">Recommendations</span>
                                                                        <div className="space-y-1.5">
                                                                            {zombie.recommendations?.map((rec, ri) => (
                                                                                <div key={ri} className="flex items-start gap-2">
                                                                                    <span className="text-hot-magenta text-xs mt-0.5">▸</span>
                                                                                    <span className="text-xs text-white/80">{rec}</span>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        )}

                        {/* No zombies found */}
                        {result.zombie_count === 0 && (
                            <section className="bordered-pane border-emerald-green/30 border-2 p-8 text-center">
                                <div className="text-4xl mb-3">✅</div>
                                <h3 className="text-lg font-bold text-emerald-green uppercase tracking-widest mb-2">No Zombie APIs Detected</h3>
                                <p className="text-sm text-muted-text">All {result.total_endpoints_found} endpoints appear to be actively used in the codebase.</p>
                            </section>
                        )}
                    </>
                )}

                {/* Empty State */}
                {!result && !loading && (
                    <section className="bordered-pane border-white/10 border-2 p-12 text-center">
                        <svg className="w-16 h-16 mx-auto mb-4 text-white/20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"></path>
                        </svg>
                        <h3 className="text-sm font-bold uppercase tracking-widest text-muted-text mb-2">Enter a GitHub Repository URL to Scan</h3>
                        <p className="text-xs text-white/30">The pipeline will fetch source code, extract API endpoints, build a call graph, and detect unused zombie APIs.</p>
                    </section>
                )}
            </div>
        </DashboardLayout>
    );
};

export default ZombieScanPage;
