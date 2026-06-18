import { useState } from 'react';
import apiClient from '../api/client';

export const useChatbot = () => {
    const [messages, setMessages] = useState([
        { role: 'assistant', text: "Hello! I am APEye Remediation AI. How can I assist you with API security today?" }
    ]);
    const [loading, setLoading] = useState(false);

    const sendMessage = async (text) => {
        if (!text.trim()) return;
        
        // Add user message to UI
        const newUserMsg = { role: 'user', text };
        setMessages(prev => [...prev, newUserMsg]);
        setLoading(true);
        
        try {
            const response = await apiClient.post('/chatbot/chat', { message: text });
            setMessages(prev => [...prev, { role: 'assistant', text: response.data.response }]);
        } catch (err) {
            setMessages(prev => [...prev, { role: 'assistant', text: `Error: ${err.message || 'Failed to connect to AI'}` }]);
        } finally {
            setLoading(false);
        }
    };

    return { messages, loading, sendMessage };
};
