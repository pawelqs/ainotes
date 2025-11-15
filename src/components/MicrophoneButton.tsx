import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, MicOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MicrophoneButtonProps {
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onDoubleClick: () => void;
}

/**
 * Microphone button for voice interaction
 * Hold to record (mouse down/up or touch)
 * Double click: Open AI settings dialog
 */
export default function MicrophoneButton({
  isRecording,
  onStartRecording,
  onStopRecording,
  onDoubleClick,
}: MicrophoneButtonProps) {
  const clickTimerRef = useRef<NodeJS.Timeout | null>(null);
  const clickCountRef = useRef(0);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (clickTimerRef.current) {
        clearTimeout(clickTimerRef.current);
      }
    };
  }, []);

  const handleMouseDown = () => {
    clickCountRef.current += 1;

    if (clickCountRef.current === 1) {
      // First click - start timer to detect single vs double click
      clickTimerRef.current = setTimeout(() => {
        // Single click - start recording
        onStartRecording();
        clickCountRef.current = 0;
      }, 300);
    } else if (clickCountRef.current === 2) {
      // Double click - cancel timer and open settings
      if (clickTimerRef.current) {
        clearTimeout(clickTimerRef.current);
      }
      onDoubleClick();
      clickCountRef.current = 0;
    }
  };

  const handleMouseUp = () => {
    // Stop recording when button is released (only if recording)
    if (isRecording) {
      onStopRecording();
    }
  };

  return (
    <Button
      size="lg"
      className={cn(
        'rounded-full w-16 h-16 shadow-lg transition-all',
        isRecording && 'bg-destructive hover:bg-destructive animate-pulse'
      )}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleMouseDown}
      onTouchEnd={handleMouseUp}
      aria-label={isRecording ? 'Zatrzymaj nagrywanie (Ctrl+M)' : 'Rozpocznij nagrywanie (Ctrl+M)'}
      aria-pressed={isRecording}
    >
      {isRecording ? (
        <MicOff className="h-6 w-6" aria-hidden="true" />
      ) : (
        <Mic className="h-6 w-6" aria-hidden="true" />
      )}
    </Button>
  );
}

