import { cn } from '@/lib/utils';
import type { Message } from '@/types';

interface ChatMessageProps {
  message: Message;
}

/**
 * Individual chat message component
 * Displays messages from user and AI assistant with different styling
 */
export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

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
            : 'bg-muted text-foreground'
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

