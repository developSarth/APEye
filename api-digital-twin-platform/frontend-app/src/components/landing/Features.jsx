import React from 'react';

const Features = () => {
    return (
        <section className="py-32 px-6 fade-in-section visible bg-ap-cream text-black">
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-20">
                    <h2 className="font-syne font-extrabold text-4xl md:text-6xl mb-6 tracking-tight">Unified Security Control</h2>
                    <p className="font-sans text-black/60 max-w-xl mx-auto text-lg">
                        Everything you need to observe, protect, and scale your API infrastructure without the friction.
                    </p>
                </div>
                
                <div className="grid grid-cols-12 gap-6 auto-rows-[240px]">
                    {/* AI Investigator */}
                    <div className="col-span-12 md:col-span-8 bg-white p-8 rounded-3xl border border-black/5 glass-card relative overflow-hidden flex flex-col justify-end group">
                        <div className="absolute top-8 left-8">
                            <div className="w-12 h-12 rounded-2xl bg-ap-cobalt text-white flex items-center justify-center mb-4">
                                <svg fill="none" height="24" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="24">
                                    <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                                </svg>
                            </div>
                        </div>
                        <div className="relative z-10">
                            <h3 className="font-syne font-bold text-3xl mb-2">AI Investigator</h3>
                            <p className="font-sans text-black/50 max-w-md">Autonomous threat hunting that understands your business logic and identifies business-logic vulnerabilities before they scale.</p>
                        </div>
                        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-ap-cobalt/5 rounded-full blur-3xl group-hover:bg-ap-cobalt/10 transition-colors"></div>
                    </div>

                    {/* Performance */}
                    <div className="col-span-12 md:col-span-4 bg-white p-8 rounded-3xl border border-black/5 glass-card flex flex-col justify-between">
                        <h4 className="text-sm font-mono font-bold uppercase tracking-widest text-ap-indigo">Performance Gains</h4>
                        <div>
                            <span className="text-6xl font-syne font-extrabold text-ap-indigo">34%</span>
                            <p className="font-sans text-black/50 mt-2">Redundancy reduction across legacy microservices.</p>
                        </div>
                    </div>

                    {/* Zombie Detection */}
                    <div className="col-span-12 md:col-span-4 bg-black text-white p-8 rounded-3xl relative overflow-hidden group">
                        <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}></div>
                        <div className="relative z-10 h-full flex flex-col justify-between">
                            <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center">
                                <div className="w-2 h-2 rounded-full bg-ap-magenta animate-pulse"></div>
                            </div>
                            <div>
                                <h3 className="font-syne font-bold text-2xl mb-2 text-white">Zombie Detection</h3>
                                <p className="font-sans text-white/50 text-sm">Kill shadow APIs and unauthenticated endpoints that haunt your production clusters.</p>
                            </div>
                        </div>
                    </div>

                    {/* Team Collaboration */}
                    <div className="col-span-12 md:col-span-8 bg-white p-8 rounded-3xl border border-black/5 glass-card flex items-center gap-12 group">
                        <div className="hidden sm:block flex-shrink-0">
                            <div className="flex -space-x-4">
                                <div className="w-16 h-16 rounded-full bg-slate-200 border-4 border-white"></div>
                                <div className="w-16 h-16 rounded-full bg-slate-300 border-4 border-white"></div>
                                <div className="w-16 h-16 rounded-full bg-slate-400 border-4 border-white"></div>
                            </div>
                        </div>
                        <div>
                            <h3 className="font-syne font-bold text-3xl mb-2">Team Collaboration</h3>
                            <p className="font-sans text-black/50">Shared workspaces for SecOps and DevTeams. Bridge the gap with automated remediation playbooks.</p>
                        </div>
                    </div>
                </div>
            </div>
            
            {/* CTA Section part of Features visually */}
            <div className="max-w-7xl mx-auto mt-32">
                <div className="bg-gradient-to-br from-ap-cobalt via-ap-indigo to-ap-magenta rounded-[3rem] p-12 md:p-24 text-center text-white relative overflow-hidden shadow-2xl">
                    <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }}></div>
                    <div className="relative z-10">
                        <h2 className="font-syne font-bold text-5xl md:text-7xl mb-8 leading-tight text-white">Ready to illuminate<br/>your API dark zones?</h2>
                        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
                            <button className="px-12 py-6 bg-white text-black font-bold rounded-full uppercase tracking-widest text-sm hover:scale-105 transition-transform cursor-pointer">
                                Get Started for Free
                            </button>
                            <a className="text-sm font-bold uppercase text-white tracking-widest border-b-2 border-white/20 pb-1 hover:border-white transition-all cursor-pointer">
                                Talk to Engineering
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Features;
