import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import type { NoteSummaryDTO } from '@/types';

interface NoteListItemProps {
  note: NoteSummaryDTO;
  isSelected: boolean;
  onClick: () => void;
  onDelete: () => void;
}

/**
 * Individual note item in the notes list
 * Displays note title, last updated time, and delete button
 */
export default function NoteListItem({
  note,
  isSelected,
  onClick,
  onDelete,
}: NoteListItemProps) {
  const formattedDate = new Date(note.updated_at).toLocaleDateString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  return (
    <div className="relative group">
      <button
        onClick={onClick}
        className={cn(
          'w-full p-3 pr-12 text-left rounded-lg transition-colors',
          'hover:bg-accent hover:text-accent-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          isSelected && 'bg-accent text-accent-foreground'
        )}
        aria-label={`${note.title || 'Bez tytułu'}, ostatnia edycja ${formattedDate}`}
        aria-current={isSelected ? 'page' : undefined}
      >
        <div className="font-medium truncate">
          {note.title || 'Bez tytułu'}
        </div>
        <div className="text-sm text-muted-foreground mt-1">
          {formattedDate}
        </div>
      </button>
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={handleDeleteClick}
        aria-label={`Usuń notatkę ${note.title || 'Bez tytułu'}`}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

