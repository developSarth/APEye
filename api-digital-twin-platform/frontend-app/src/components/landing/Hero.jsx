import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRepoAnalysis } from '../../hooks/useRepoAnalysis';

const Hero = () => {
    const [repoUrl, setRepoUrl] = useState('');
    const { analyze, loading, error } = useRepoAnalysis();
    const navigate = useNavigate();

    const handleAnalyze = async () => {
        if (!repoUrl.trim()) return;
        const result = await analyze(repoUrl.trim());
        if (result) {
            navigate('/dashboard');
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') handleAnalyze();
    };

    return (
        <section className="relative min-h-screen pt-32 pb-20 px-6 flex flex-col items-center justify-center overflow-hidden bg-ap-cream text-black">
            <div className="aurora-bg"></div>
            
            <div className="absolute top-1/4 left-10 animate-float opacity-20 hidden lg:block" style={{ animationDelay: "0s" }}>
                <svg className="text-ap-indigo" height="120" viewBox="0 0 100 100" width="120">
                    <circle cx="50" cy="50" fill="none" r="40" stroke="currentColor" strokeDasharray="10 5" strokeWidth="2"></circle>
                    <circle className="animate-pulse-slow" cx="50" cy="50" fill="currentColor" r="10"></circle>
                </svg>
            </div>
            
            <div className="absolute bottom-1/4 right-10 animate-float opacity-20 hidden lg:block" style={{ animationDelay: "-3s" }}>
                <svg className="text-ap-magenta" height="80" viewBox="0 0 100 100" width="80">
                    <path d="M10 50 L90 50 M50 10 L50 90" stroke="currentColor" strokeWidth="2"></path>
                    <circle cx="50" cy="50" fill="none" r="20" stroke="currentColor" strokeWidth="1"></circle>
                </svg>
            </div>
            
            <div className="max-w-5xl w-full text-center z-10 fade-in-section visible">
                <span className="inline-block px-4 py-1.5 rounded-full border border-ap-indigo/20 text-ap-indigo font-mono text-xs font-bold uppercase tracking-widest mb-8 bg-white/50">
                    Next-Gen API Observability
                </span>
                <h1 className="font-syne text-6xl md:text-8xl lg:text-9xl mb-8 font-extrabold leading-[0.9] tracking-tighter">
                    See Every Risk.<br/>
                    <span className="text-gradient">Ship With Confidence.</span>
                </h1>
                <p className="text-lg md:text-xl text-black/60 max-w-2xl mx-auto mb-12 font-sans leading-relaxed">
                    Secure your modern stack with the industry's first autonomous security twin. Paste your GitHub repository below to analyze your API surface.
                </p>

                {/* Repository Input */}
                <div className="max-w-2xl mx-auto mb-6">
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                        <div className="flex-grow relative">
                            <div className="absolute left-5 top-1/2 -translate-y-1/2 text-black/30">
                                <svg fill="none" height="20" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="20">
                                    <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22"></path>
                                </svg>
                            </div>
                            <input
                                type="text"
                                value={repoUrl}
                                onChange={(e) => setRepoUrl(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="https://github.com/owner/repository"
                                disabled={loading}
                                className="w-full pl-14 pr-5 py-5 rounded-full bg-white border-2 border-black/10 text-black font-sans text-base focus:outline-none focus:border-ap-indigo/40 focus:ring-4 focus:ring-ap-indigo/10 transition-all placeholder:text-black/30 disabled:opacity-60"
                                id="repo-url-input"
                            />
                        </div>
                        <button
                            onClick={handleAnalyze}
                            disabled={loading || !repoUrl.trim()}
                            className="px-10 py-5 rounded-full text-white font-bold shimmer-btn uppercase tracking-widest text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 min-w-[180px]"
                            id="analyze-button"
                        >
                            {loading ? (
                                <>
                                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" fill="currentColor"></path>
                                    </svg>
                                    Analyzing...
                                </>
                            ) : (
                                <>
                                    <svg fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="18">
                                        <circle cx="11" cy="11" r="8"></circle>
                                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                                    </svg>
                                    Analyze
                                </>
                            )}
                        </button>
                    </div>

                    {error && (
                        <div className="mt-4 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium text-left">
                            <span className="font-bold">Error:</span> {error}
                        </div>
                    )}

                    {loading && (
                        <div className="mt-6 flex flex-col items-center gap-3">
                            <div className="w-full max-w-md bg-black/5 rounded-full h-2 overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-ap-cobalt via-ap-indigo to-ap-magenta rounded-full animate-loading-bar"></div>
                            </div>
                            <p className="text-sm text-black/40 font-medium">Fetching repository structure, languages, and dependencies...</p>
                        </div>
                    )}
                </div>

                <p className="text-xs text-black/30 font-mono">
                    Works with any public GitHub repository • No sign-up required
                </p>
            </div>
        </section>
    );
};

export default Hero;
