import React, { useState, useRef, useEffect } from 'react';
import { agentAPI } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';

const AIAgent = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: 'Hello! 👋 I\'m InterviewPro AI, your personal interview coach.\n\nI can help you with:\n- 📝 Interview preparation tips\n- 🎯 Practice questions\n- 💡 Improve your answers\n- 📊 Analyze performance\n\nWhat would you like to work on today?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const quickPrompts = [
    { icon: '💡', text: 'Give me interview tips' },
    { icon: '💻', text: 'Practice a technical question' },
    { icon: '🤝', text: 'Practice behavioral question' },
    { icon: '💰', text: 'Salary negotiation tips' },
    { icon: '🧘', text: 'How to handle nervousness' },
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (messageText) => {
    const text = typeof messageText === 'string' ? messageText : input.trim();
    if (!text || loading) return;

    const userMessage = { id: Date.now(), role: 'user', content: text };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      // Send history so it remembers the context
      const historyPayload = newMessages.map((m) => ({ role: m.role, content: m.content }));
      const response = await agentAPI.chat({
        message: text,
        history: historyPayload,
      });
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', content: response.data.response }]);
    } catch (err) {
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', content: 'Sorry, I encountered an error. Please try again or check your backend connection.' }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="agent-page-container">
      <div className="agent-header-glass">
        <motion.div
          className="agent-title-section"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="agent-avatar-glow">
            <span role="img" aria-label="robot">🤖</span>
            <div className="status-dot"></div>
          </div>
          <div>
            <h1>InterviewPro AI</h1>
            <p className="subtitle">Your 24/7 Personal Interview Coach</p>
          </div>
        </motion.div>
      </div>

      <div className="chat-interface-wrapper">
        <div className="chat-messages-area">
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                className={`message-row ${msg.role}`}
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
              >
                {msg.role === 'assistant' && (
                  <div className="msg-avatar ai-bg">🤖</div>
                )}
                <div className="message-bubble">
                  {msg.content.split('\n').map((line, i) => (
                    <React.Fragment key={i}>
                      {line}
                      {i !== msg.content.split('\n').length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </div>
                {msg.role === 'user' && (
                  <div className="msg-avatar user-bg">👤</div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <motion.div
              className="message-row assistant"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="msg-avatar ai-bg">🤖</div>
              <div className="message-bubble typing-bubble">
                <div className="typing-dots">
                  <span></span><span></span><span></span>
                </div>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} className="scroll-anchor" />
        </div>

        <div className="interaction-deck">
          {messages.length <= 3 && (
            <motion.div
              className="quick-prompts-scroller"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {quickPrompts.map((prompt, idx) => (
                <motion.button
                  key={idx}
                  className="quick-prompt-pill"
                  onClick={() => sendMessage(prompt.text)}
                  disabled={loading}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="prompt-icon">{prompt.icon}</span>
                  {prompt.text}
                </motion.button>
              ))}
            </motion.div>
          )}

          <div className="chat-input-glass">
            <textarea
              ref={inputRef}
              className="agent-text-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Message InterviewPro AI..."
              disabled={loading}
              rows={1}
            />
            <motion.button
              className="btn-agent-send"
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </motion.button>
          </div>
          <div className="input-footer">
            InterviewPro AI can make mistakes. Remember to verify formatting and details.
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAgent;