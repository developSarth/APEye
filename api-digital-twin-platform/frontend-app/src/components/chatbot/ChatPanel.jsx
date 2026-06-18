import React, { useState, useEffect, useRef } from 'react';
import { useChatbot } from '../../hooks/useChatbot';

const ChatPanel = ({ isOpen, onClose }) => {
    const { messages, loading, sendMessage } = useChatbot();
    const [inputValue, setInputValue] = useState('');
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = () => {
        if (!inputValue.trim() || loading) return;
        sendMessage(inputValue);
        setInputValue('');
    };

    return (
        <div className={`fixed top-24 right-0 w-80 glass-card rounded-l-2xl shadow-2xl border-ap-cobalt/20 z-50 overflow-hidden transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="bg-ap-cobalt p-3 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-white/20 flex items-center justify-center text-white">
                        <svg fill="none" height="14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 24 24" width="14">
                            <path d="M12 8V4H8"></path>
                            <rect height="12" rx="2" width="16" x="4" y="8"></rect>
                            <path d="M2 14h2"></path>
                            <path d="M20 14h2"></path>
                            <path d="M15 13v2"></path>
                            <path d="M9 13v2"></path>
                        </svg>
                    </div>
                    <span className="text-white text-[10px] font-bold uppercase tracking-widest">APEye Remediation AI</span>
                </div>
                <button onClick={onClose} className="text-white/50 hover:text-white transition-colors cursor-pointer">
                    <svg fill="none" height="12" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="12">
                        <path d="M18 6 6 18"></path>
                        <path d="m6 6 12 12"></path>
                    </svg>
                </button>
            </div>
            
            <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto bg-ap-cream text-black">
                {messages.map((msg, i) => (
                    msg.role === 'assistant' ? (
                        <div key={i} className="bg-black/5 p-3 rounded-xl rounded-tl-none">
                            <p className="text-[11px] leading-relaxed font-sans">{msg.text}</p>
                        </div>
                    ) : (
                        <div key={i} className="flex justify-end">
                            <div className="px-4 py-2 bg-ap-cobalt text-white rounded-lg text-[10px] font-bold">
                                {msg.text}
                            </div>
                        </div>
                    )
                ))}
                {loading && (
                    <div className="bg-black/5 p-3 rounded-xl rounded-tl-none w-24">
                        <div className="flex gap-1 justify-center">
                            <div className="w-1.5 h-1.5 bg-black/40 rounded-full animate-bounce"></div>
                            <div className="w-1.5 h-1.5 bg-black/40 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                            <div className="w-1.5 h-1.5 bg-black/40 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            
            <div className="p-4 bg-ap-cream relative border-t border-black/5">
                <input 
                    className="w-full bg-black/5 border-none rounded-lg text-xs py-2 pl-3 pr-8 focus:ring-ap-cobalt text-black placeholder:text-black/40" 
                    placeholder="Ask for remediation..." 
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    disabled={loading}
                />
                <div onClick={handleSend} className="absolute right-6 top-1/2 mt-0 transform -translate-y-1/2 text-ap-cobalt cursor-pointer hover:text-ap-indigo transition-colors">
                    <svg fill="none" height="14" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="14">
                        <path d="m22 2-7 20-4-9-9-4Z"></path>
                        <path d="M22 2 11 13"></path>
                    </svg>
                </div>
            </div>
            
            <div className="absolute top-1/2 -left-1 transform -translate-y-1/2 bg-ap-cobalt w-1 h-20 rounded-r"></div>
        </div>
    );
};

export default ChatPanel;
