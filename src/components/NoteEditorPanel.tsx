import { useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import ActionButtons from '@/components/ActionButtons';
import MicrophoneButton from '@/components/MicrophoneButton';
import type { ActiveNoteState } from '@/types';

interface NoteEditorPanelProps {
  activeNote: ActiveNoteState | null;
  onTitleChange: (title: string) => void;
  onContentChange: (content: string) => void;
  onSave: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onUndo: () => void;
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onMicrophoneDoubleClick: () => void;
}

/**
 * Central panel for editing active note
 * Displays title, content editor, action buttons, and microphone button
 */
export default function NoteEditorPanel({
  activeNote,
  onTitleChange,
  onContentChange,
  onSave,
  onCopy,
  onDelete,
  onUndo,
  isRecording,
  onStartRecording,
  onStopRecording,
  onMicrophoneDoubleClick,
}: NoteEditorPanelProps) {
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Focus on title input when a new empty note is created
  useEffect(() => {
    if (activeNote && !activeNote.title && !activeNote.content) {
      titleInputRef.current?.focus();
    }
  }, [activeNote?.note_id]);

  if (!activeNote) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        Wybierz notatkę lub utwórz nową
      </div>
    );
  }

  return (
    <main className="flex flex-col h-full" aria-label="Edytor notatek">
      {/* Action buttons */}
      <div className="p-4 border-b border-border flex-shrink-0">
        <ActionButtons
          onCopy={onCopy}
          onDelete={onDelete}
          onUndo={onUndo}
          canUndo={activeNote.canUndo}
          isSaving={activeNote.isSaving}
        />
      </div>

      {/* Note editor */}
      <div className="flex-1 flex flex-col p-4 gap-4 min-h-0">
        {/* Title input */}
        <Input
          ref={titleInputRef}
          value={activeNote.title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Tytuł notatki"
          className="text-lg font-semibold flex-shrink-0"
          aria-label="Tytuł notatki"
        />

        {/* Content textarea with scroll */}
        <div className="flex-1 min-h-0">
          <Textarea
            value={activeNote.content}
            onChange={(e) => onContentChange(e.target.value)}
            placeholder="Wpisz treść notatki..."
            className="w-full h-full resize-none font-mono text-sm"
            aria-label="Treść notatki"
          />
        </div>

        {/* Save indicator */}
        <div className="flex-shrink-0">
          {activeNote.isDirty && (
            <div className="text-xs text-muted-foreground" role="status" aria-live="polite">
              Niezapisane zmiany (Ctrl+S aby zapisać)
            </div>
          )}
          {activeNote.isSaving && (
            <div className="text-xs text-muted-foreground" role="status" aria-live="polite">
              Zapisywanie...
            </div>
          )}
        </div>
      </div>

      {/* Microphone button - fixed at bottom right */}
      <div className="absolute bottom-6 right-6 z-10">
        <MicrophoneButton
          isRecording={isRecording}
          onStartRecording={onStartRecording}
          onStopRecording={onStopRecording}
          onDoubleClick={onMicrophoneDoubleClick}
        />
      </div>
    </main>
  );
}

