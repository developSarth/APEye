import React, { useState } from 'react';
import Sidebar from './Sidebar';
import ChatPanel from '../chatbot/ChatPanel';

const DashboardLayout = ({ children }) => {
    const [chatOpen, setChatOpen] = useState(false);

    return (
        <div className="dark bg-page-bg text-white font-mono overflow-hidden selection:bg-electric-blue selection:text-black">
            <div className="flex h-screen w-full">
                <Sidebar />
                <main className="flex-grow flex flex-col h-screen overflow-y-auto custom-scrollbar bg-black">
                    {children}
                </main>
            </div>
            <ChatPanel isOpen={chatOpen} onClose={() => setChatOpen(false)} />
            {!chatOpen && (
                <button
                    onClick={() => setChatOpen(true)}
                    className="fixed bottom-6 right-6 w-14 h-14 bg-electric-blue border-2 border-white text-white flex items-center justify-center hover:bg-white hover:text-electric-blue transition-all z-50 shadow-lg cursor-pointer"
                    title="Open AI Assistant"
                >
                    <svg fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="24">
                        <path d="M12 8V4H8"></path>
                        <rect height="12" rx="2" width="16" x="4" y="8"></rect>
                        <path d="M2 14h2"></path>
                        <path d="M20 14h2"></path>
                        <path d="M15 13v2"></path>
                        <path d="M9 13v2"></path>
                    </svg>
                </button>
            )}
        </div>
    );
};

export default DashboardLayout;
