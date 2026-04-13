import { useState, useRef, useEffect } from 'react';
import { Message } from '../types';
import { sendMessage } from '../api/client';

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const addMessage = (message: Message) => {
    setMessages(prev => [...prev, message]);
  };

  const updateLastMessage = (updates: Partial<Message>) => {
    setMessages(prev => {
      const last = prev[prev.length - 1];
      if (!last) return prev;
      return [...prev.slice(0, -1), { ...last, ...updates }];
    });
  };

  const send = async (content: string) => {
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: Date.now(),
    };

    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      isTyping: true,
    };

    setMessages(prev => [...prev, userMessage, assistantMessage]);
    setIsLoading(true);

    try {
      const response = await sendMessage(content);
      updateLastMessage({
        content: response.answer,
        sources: response.sources,
        isTyping: false,
      });
    } catch (error) {
      console.error('Chat error:', error);
      updateLastMessage({
        content: 'Sorry, I encountered an error. Please try again.',
        isTyping: false,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return {
    messages,
    isLoading,
    send,
    addMessage,
  };
}
