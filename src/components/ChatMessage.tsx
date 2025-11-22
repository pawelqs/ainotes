import { cn } from '@/lib/utils';
import type { Message } from '@/types';
import { Wrench } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
}

/**
 * Individual chat message component
 * Displays messages from user, AI assistant, and tool executions with different styling
 */
export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const isTool = message.role === 'tool';
  const isAssistant = message.role === 'assistant';

  // For tool messages, parse and display in a more readable format
  if (isTool) {
    // Extract tool name from content
    const toolNameMatch = message.content.match(/Tool "([^"]+)"/);
    const toolName = toolNameMatch ? toolNameMatch[1] : 'Unknown tool';
    
    return (
      <div className="flex flex-col gap-1 items-start">
        <div className="rounded-lg px-3 py-2 max-w-[85%] bg-accent/50 text-accent-foreground border border-accent">
          <div className="flex items-center gap-2 text-xs">
            <Wrench className="h-3 w-3" aria-hidden="true" />
            <span className="font-medium">{toolName}</span>
          </div>
        </div>
        <span className="text-xs text-muted-foreground">
          {new Date(message.timestamp).toLocaleTimeString('pl-PL', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-1',
        isUser ? 'items-end' : 'items-start'
      )}
    >
      <div
        className={cn(
          'rounded-lg px-4 py-2 max-w-[85%]',
          isUser
            ? 'bg-primary text-primary-foreground'
            : isAssistant
            ? 'bg-muted text-foreground'
            : 'bg-muted/50 text-muted-foreground'
        )}
      >
        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
      </div>
      <span className="text-xs text-muted-foreground">
        {new Date(message.timestamp).toLocaleTimeString('pl-PL', {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </span>
    </div>
  );
}

