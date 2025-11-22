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
  const pressTimeRef = useRef<number>(0);
  const lastReleaseTimeRef = useRef<number>(0);
  const doubleClickTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isWaitingForDoubleClickRef = useRef(false);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (doubleClickTimerRef.current) {
        clearTimeout(doubleClickTimerRef.current);
      }
    };
  }, []);

  const handleMouseDown = () => {
    // Record when button was pressed
    pressTimeRef.current = Date.now();

    // Check if this is potentially a double click (within 400ms of last release)
    const timeSinceLastRelease = pressTimeRef.current - lastReleaseTimeRef.current;
    
    if (isWaitingForDoubleClickRef.current && timeSinceLastRelease < 400) {
      // This is a double click - cancel any pending actions and open settings
      if (doubleClickTimerRef.current) {
        clearTimeout(doubleClickTimerRef.current);
        doubleClickTimerRef.current = null;
      }
      isWaitingForDoubleClickRef.current = false;
      onDoubleClick();
      return;
    }

    // Start recording immediately (push-to-talk behavior)
    if (!isRecording) {
      onStartRecording();
    }
  };

  const handleMouseUp = () => {
    // Record when button was released
    const releaseTime = Date.now();
    const pressDuration = releaseTime - pressTimeRef.current;
    lastReleaseTimeRef.current = releaseTime;

    // Stop recording when button is released
    if (isRecording) {
      onStopRecording();
    }

    // If press was very short (< 300ms), it might be part of a double click
    // Wait a bit to see if another click comes
    if (pressDuration < 300) {
      isWaitingForDoubleClickRef.current = true;
      
      // Clear any existing timer
      if (doubleClickTimerRef.current) {
        clearTimeout(doubleClickTimerRef.current);
      }
      
      // Set timer to reset double click detection
      doubleClickTimerRef.current = setTimeout(() => {
        isWaitingForDoubleClickRef.current = false;
        doubleClickTimerRef.current = null;
      }, 400);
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
      aria-label={isRecording ? 'Nagrywanie (puść aby wysłać)' : 'Przytrzymaj aby nagrać (Ctrl+M)'}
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

