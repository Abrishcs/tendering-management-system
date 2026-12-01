import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const AIAssistant = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        {
            id: 1,
            type: 'bot',
            text: 'Hello! 👋 I am the WSU Virtual Assistant. I can help you understand how to participate in tenders. What would you like to know?'
        }
    ]);
    const [inputText, setInputText] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const suggestedQuestions = [
        "How to participate?",
        "How do I register?",
        "What documents do I need?",
        "Contact support"
    ];

    const handleSend = async (text) => {
        if (!text.trim()) return;

        // Add user message
        const userMsgId = Date.now();
        setMessages(prev => [...prev, { id: userMsgId, type: 'user', text }]);
        setInputText('');
        setIsTyping(true);

        // Simulate AI processing
        setTimeout(() => {
            const response = generateResponse(text);
            setMessages(prev => [...prev, { id: Date.now() + 1, type: 'bot', text: response }]);
            setIsTyping(false);
        }, 1000);
    };

    const generateResponse = (query) => {
        const lowerQuery = query.toLowerCase();

        if (lowerQuery.includes('participate') || (lowerQuery.includes('how') && lowerQuery.includes('work'))) {
            return "Participating is easy! Here is the process:\n\n1. **Register & Verify**: Create a supplier account and upload your business documents.\n2. **Browse Tenders**: Find opportunities in the 'Available Tenders' section.\n3. **Submit Proposal**: Download documents and submit your technical & financial offers.\n4. **Win & Deliver**: Track your status and sign the contract if awarded.";
        }
        if (lowerQuery.includes('register') || lowerQuery.includes('sign up')) {
            return "To register, click the 'Sign Up' button in the top right corner. You'll need to provide your business details, TIN number, and valid trade license.";
        }
        if (lowerQuery.includes('document') || lowerQuery.includes('requirement')) {
            return "Typically, you need: \n1. Valid Trade License\n2. TIN Certificate\n3. VAT Registration\n4. Tax Clearance Certificate";
        }
        if (lowerQuery.includes('submit') || lowerQuery.includes('bid')) {
            return "Once registered and logged in:\n1. Find a tender in 'Available Tenders'\n2. Click 'View Details'\n3. Download documents\n4. Upload your technical and financial proposals.";
        }
        if (lowerQuery.includes('contact') || lowerQuery.includes('support') || lowerQuery.includes('help')) {
            return "You can reach our support team at procurement@wsu.edu.et or call +251 46 551 4333.";
        }
        if (lowerQuery.includes('hello') || lowerQuery.includes('hi')) {
            return "Hello there! How can I assist you with the WSU Tendering System today?";
        }

        return "I'm not sure about that specific detail yet. You can try asking about 'registration', 'documents', or 'bidding process', or contact our support team.";
    };

    return (
        <>
            {/* Floating Toggle Button */}
            <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    position: 'fixed',
                    bottom: '30px',
                    right: '30px',
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    background: '#f59e0b', // Cultural accent
                    color: 'white',
                    border: 'none',
                    boxShadow: '0 4px 20px rgba(245, 158, 11, 0.4)',
                    cursor: 'pointer',
                    zIndex: 1000,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '30px'
                }}
            >
                {isOpen ? '✕' : '🤖'}
            </motion.button>

            {/* Chat Window */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.9 }}
                        style={{
                            position: 'fixed',
                            bottom: '100px',
                            right: '30px',
                            width: '350px',
                            height: '500px',
                            background: 'white',
                            borderRadius: '20px',
                            boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
                            zIndex: 1000,
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            border: '1px solid #fed7aa'
                        }}
                    >
                        {/* Header */}
                        <div style={{
                            padding: '20px',
                            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px'
                        }}>
                            <div style={{ fontSize: '24px' }}>🤖</div>
                            <div>
                                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '700' }}>WSU Assistant</h3>
                                <p style={{ margin: 0, fontSize: '0.8rem', opacity: 0.9 }}>Online & Ready to Help</p>
                            </div>
                        </div>

                        {/* Messages Area */}
                        <div style={{
                            flex: 1,
                            padding: '20px',
                            overflowY: 'auto',
                            background: '#f8fafc',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '16px'
                        }}>
                            {messages.map((msg) => (
                                <div
                                    key={msg.id}
                                    style={{
                                        alignSelf: msg.type === 'user' ? 'flex-end' : 'flex-start',
                                        maxWidth: '80%',
                                        background: msg.type === 'user' ? '#f59e0b' : 'white',
                                        color: msg.type === 'user' ? 'white' : '#1e293b',
                                        padding: '12px 16px',
                                        borderRadius: msg.type === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                                        boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                                        fontSize: '0.95rem',
                                        lineHeight: '1.5',
                                        whiteSpace: 'pre-wrap'
                                    }}
                                >
                                    {msg.text}
                                </div>
                            ))}
                            {isTyping && (
                                <div style={{
                                    alignSelf: 'flex-start',
                                    background: 'white',
                                    padding: '12px 16px',
                                    borderRadius: '20px 20px 20px 4px',
                                    color: '#64748b',
                                    fontSize: '0.9rem'
                                }}>
                                    Typing...
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Suggestions */}
                        <div style={{
                            padding: '10px 20px',
                            background: 'white',
                            borderTop: '1px solid #e2e8f0',
                            display: 'flex',
                            gap: '8px',
                            overflowX: 'auto',
                            whiteSpace: 'nowrap',
                            scrollbarWidth: 'none'
                        }}>
                            {suggestedQuestions.map((q, i) => (
                                <button
                                    key={i}
                                    onClick={() => handleSend(q)}
                                    style={{
                                        padding: '6px 12px',
                                        borderRadius: '20px',
                                        border: '1px solid #fed7aa',
                                        background: '#fff7ed',
                                        color: '#d97706',
                                        fontSize: '0.8rem',
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap'
                                    }}
                                >
                                    {q}
                                </button>
                            ))}
                        </div>

                        {/* Input Area */}
                        <div style={{
                            padding: '16px',
                            background: 'white',
                            borderTop: '1px solid #e2e8f0',
                            display: 'flex',
                            gap: '10px'
                        }}>
                            <input
                                type="text"
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSend(inputText)}
                                placeholder="Type your question..."
                                style={{
                                    flex: 1,
                                    padding: '10px 16px',
                                    borderRadius: '24px',
                                    border: '1px solid #e2e8f0',
                                    outline: 'none',
                                    fontSize: '0.95rem'
                                }}
                            />
                            <button
                                onClick={() => handleSend(inputText)}
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '50%',
                                    background: '#f59e0b',
                                    color: 'white',
                                    border: 'none',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}
                            >
                                ➤
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default AIAssistant;
