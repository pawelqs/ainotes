import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import ChatMessage from '@/components/ChatMessage';
import type { Message } from '@/types';

interface ChatPanelProps {
  messages: Message[];
  onSendMessage: (content: string) => void;
  isLoading: boolean;
}

/**
 * Right panel displaying chat history with AI assistant
 * Allows text-based interaction with AI
 */
export default function ChatPanel({
  messages,
  onSendMessage,
  isLoading,
}: ChatPanelProps) {
  const [inputValue, setInputValue] = useState('');

  const handleSend = () => {
    if (!inputValue.trim() || isLoading) return;
    onSendMessage(inputValue);
    setInputValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <aside className="flex flex-col h-full" aria-label="Czat z asystentem AI">
      {/* Header */}
      <div className="p-4 border-b border-border flex-shrink-0">
        <h2 className="font-semibold">Asystent AI</h2>
      </div>

      {/* Messages */}
      <div className="flex-1 min-h-0">
        <ScrollArea className="h-full">
          <div className="p-4" role="log" aria-live="polite" aria-atomic="false">
            {messages.filter(m => m.role !== 'system').length === 0 ? (
              <div className="text-center text-muted-foreground py-8" role="status">
                Rozpocznij rozmowę z asystentem AI
              </div>
            ) : (
              <div className="space-y-4">
                {messages
                  .filter(m => m.role !== 'system')
                  .map((message) => (
                    <ChatMessage key={message.id} message={message} />
                  ))}
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border flex-shrink-0">
        <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Wpisz wiadomość..."
            disabled={isLoading}
            aria-label="Wiadomość do asystenta AI"
          />
          <Button
            type="submit"
            onClick={handleSend}
            disabled={!inputValue.trim() || isLoading}
            size="icon"
            aria-label="Wyślij wiadomość"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      </div>
    </aside>
  );
}

