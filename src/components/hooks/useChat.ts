import { useState, useCallback } from 'react';
import type { Message } from '@/types';

interface UseChatOptions {
  onAIResponse: (content: string) => void;
}

/**
 * Custom hook for managing chat interactions with AI
 * Handles sending messages (text or audio) and receiving responses
 */
export function useChat({ onAIResponse }: UseChatOptions) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  /**
   * Send message to AI (text or audio)
   * For now, this is mocked - it adds the message to chat history
   * and triggers a mock AI response that updates the note content
   */
  const sendMessage = useCallback(
    async (data: string | Blob) => {
      setIsLoading(true);

      try {
        let userContent: string;

        // Handle audio blob (future: send to transcription API)
        if (data instanceof Blob) {
          // Mock transcription
          userContent = '[Transkrypcja nagrania głosowego]';
        } else {
          // Text message
          userContent = data;
        }

        // Add user message to chat
        const userMessage: Message = {
          id: `user-${Date.now()}`,
          role: 'user',
          content: userContent,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, userMessage]);

        // Mock AI response - in the future, this would call /api/chat
        setTimeout(() => {
          const mockAIText = '\n\n---\n*To jest przykładowy tekst dodany przez AI.*';
          onAIResponse(mockAIText);

          // Add assistant message to chat
          const assistantMessage: Message = {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: 'Dodałem przykładowy tekst do notatki.',
            timestamp: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, assistantMessage]);
          setIsLoading(false);
        }, 500);
      } catch (error) {
        console.error('Error sending message:', error);
        setIsLoading(false);
        throw error;
      }
    },
    [onAIResponse]
  );

  return {
    messages,
    isLoading,
    sendMessage,
  };
}

