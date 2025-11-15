import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Settings, Plus } from 'lucide-react';
import type { NoteSummaryDTO } from '@/types';
import NoteListItem from '@/components/NoteListItem';

interface NotesListPanelProps {
  notes: NoteSummaryDTO[];
  activeNoteId: string | null;
  onSelectNote: (noteId: string) => void;
  onCreateNewNote: () => void;
  onDeleteNote: (noteId: string) => void;
  isLoading: boolean;
  onSettingsClick: () => void;
}

/**
 * Left panel displaying list of user's notes
 * Includes "New Note" and "Settings" action buttons
 */
export default function NotesListPanel({
  notes,
  activeNoteId,
  onSelectNote,
  onCreateNewNote,
  onDeleteNote,
  isLoading,
  onSettingsClick,
}: NotesListPanelProps) {
  return (
    <nav className="flex flex-col h-full" aria-label="Lista notatek">
      {/* Header with actions */}
      <div className="p-4 border-b border-border space-y-2">
        <Button
          onClick={onCreateNewNote}
          className="w-full"
          disabled={isLoading}
          aria-label="Utwórz nową notatkę (Ctrl+N)"
        >
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
          Nowa notatka
        </Button>
        <Button
          onClick={onSettingsClick}
          variant="outline"
          className="w-full"
          disabled={isLoading}
          aria-label="Otwórz ustawienia AI (Ctrl+,)"
        >
          <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
          Ustawienia
        </Button>
      </div>

      {/* Notes list */}
      <ScrollArea className="flex-1">
        {isLoading && notes.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground" role="status" aria-live="polite">
            Ładowanie...
          </div>
        ) : notes.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground" role="status">
            Brak notatek. Utwórz pierwszą notatkę!
          </div>
        ) : (
          <ul className="p-2" role="list" aria-label="Twoje notatki">
            {notes.map((note) => (
              <li key={note.note_id}>
                <NoteListItem
                  note={note}
                  isSelected={note.note_id === activeNoteId}
                  onClick={() => onSelectNote(note.note_id)}
                  onDelete={() => onDeleteNote(note.note_id)}
                />
              </li>
            ))}
          </ul>
        )}
      </ScrollArea>
    </nav>
  );
}

