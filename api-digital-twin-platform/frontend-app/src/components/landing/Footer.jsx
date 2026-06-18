import React from 'react';

const Footer = () => {
    return (
        <footer className="py-20 px-6 border-t border-black/5 bg-ap-cream text-black">
            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
                <div>
                    <div className="flex items-center gap-2 mb-6">
                        <svg className="text-ap-cobalt" height="24" viewBox="0 0 100 100" width="24">
                            <circle cx="50" cy="50" fill="none" r="45" stroke="currentColor" strokeWidth="8"></circle>
                            <circle cx="50" cy="50" fill="currentColor" r="15"></circle>
                        </svg>
                        <span className="font-syne font-bold text-lg tracking-tighter text-black">APEye</span>
                    </div>
                    <p className="text-black/40 text-sm max-w-xs font-sans">
                        The autonomous API security platform for modern engineering teams. Built in San Francisco.
                    </p>
                </div>
                
                <div className="grid grid-cols-2 gap-8">
                    <div>
                        <h6 className="text-[10px] font-bold uppercase tracking-[0.2em] mb-4 text-black/30">Product</h6>
                        <ul className="space-y-3 text-sm font-medium">
                            <li><a className="hover:text-ap-indigo transition-colors cursor-pointer text-black">Platform</a></li>
                            <li><a className="hover:text-ap-indigo transition-colors cursor-pointer text-black">Pricing</a></li>
                            <li><a className="hover:text-ap-indigo transition-colors cursor-pointer text-black">Changelog</a></li>
                        </ul>
                    </div>
                    <div>
                        <h6 className="text-[10px] font-bold uppercase tracking-[0.2em] mb-4 text-black/30">Legal</h6>
                        <ul className="space-y-3 text-sm font-medium">
                            <li><a className="hover:text-ap-indigo transition-colors cursor-pointer text-black">Privacy</a></li>
                            <li><a className="hover:text-ap-indigo transition-colors cursor-pointer text-black">Terms</a></li>
                            <li><a className="hover:text-ap-indigo transition-colors cursor-pointer text-black">Security</a></li>
                        </ul>
                    </div>
                </div>
                
                <div className="flex flex-col items-start md:items-end justify-between">
                    <div className="flex gap-4">
                        <a className="w-10 h-10 rounded-full border border-black/5 flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer text-black">𝕏</a>
                        <a className="w-10 h-10 rounded-full border border-black/5 flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer text-black">in</a>
                    </div>
                    <p className="text-black/30 text-[10px] font-mono mt-8 md:mt-0">© 2024 APEYE TECHNOLOGIES INC.</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
