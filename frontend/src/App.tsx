import { useState } from 'react';
import { useChat } from './hooks/useChat';
import { Message } from './types';

const SUGGESTIONS = [
  "What is our 401(k) matching policy?",
  "How much PTO do I get?",
  "Can I work remotely?",
  "What health insurance options do I have?",
  "How does parental leave work?",
];

function App() {
  const [input, setInput] = useState('');
  const { messages, isLoading, send } = useChat();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    send(input.trim());
    setInput('');
  };

  const handleSuggestion = (suggestion: string) => {
    if (isLoading) return;
    send(suggestion);
  };

  return (
    <div className="app">
      <header className="header">
        <h1>HR Copilot</h1>
        <p>Ask questions about company policies and benefits</p>
      </header>

      <div className="chat-container">
        <div className="messages">
          {messages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🤖</div>
              <h3>Welcome to HR Copilot</h3>
              <p>Ask me anything about company policies, benefits, or HR questions</p>
              <div className="suggestions">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    className="suggestion-chip"
                    onClick={() => handleSuggestion(suggestion)}
                    disabled={isLoading}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <form className="input-container" onSubmit={handleSubmit}>
          <div className="input-wrapper">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              disabled={isLoading}
            />
            <button type="submit" disabled={!input.trim() || isLoading}>
              {isLoading ? 'Sending...' : 'Send'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  return (
    <div className={`message ${message.role}`}>
      <div className="message-avatar">
        {message.role === 'user' ? '👤' : '🤖'}
      </div>
      <div className="message-content">
        {message.isTyping ? (
          <div className="typing-indicator">
            <span></span>
            <span></span>
            <span></span>
          </div>
        ) : (
          <>
            <div className="message-bubble">{message.content}</div>
            {message.sources && message.sources.length > 0 && (
              <div className="sources">
                <div className="sources-title">Sources</div>
                {message.sources.map((source, idx) => (
                  <div key={idx} className="source-item">
                    <div className="source-name">{source.source}</div>
                    <div className="source-text">{source.text}</div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default App;
