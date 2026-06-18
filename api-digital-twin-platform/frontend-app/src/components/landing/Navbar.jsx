import React from 'react';
import { Link } from 'react-router-dom';

const Navbar = () => {
    return (
        <nav className="fixed top-0 w-full z-50 px-6 py-4 flex justify-between items-center bg-ap-cream/80 backdrop-blur-md border-b border-black/5">
            <div className="flex items-center gap-2">
                <svg className="text-ap-cobalt" height="32" viewBox="0 0 100 100" width="32">
                    <circle cx="50" cy="50" fill="none" r="45" stroke="currentColor" strokeWidth="8"></circle>
                    <circle cx="50" cy="50" fill="currentColor" r="15"></circle>
                    <path d="M20 50 Q50 10 80 50" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="4"></path>
                </svg>
                <span className="font-syne font-bold text-xl tracking-tighter text-black">APEye</span>
            </div>
            <div className="hidden md:flex gap-8 font-medium text-sm tracking-wide uppercase text-black">
                <a className="hover:text-ap-indigo transition-colors cursor-pointer text-black">Product</a>
                <a className="hover:text-ap-indigo transition-colors cursor-pointer text-black">Case Studies</a>
                <a className="hover:text-ap-indigo transition-colors cursor-pointer text-black">Documentation</a>
            </div>
            <Link to="/dashboard" className="px-6 py-2.5 rounded-full text-white text-sm font-bold shimmer-btn uppercase tracking-widest cursor-pointer">
                Get Access
            </Link>
        </nav>
    );
};

export default Navbar;
