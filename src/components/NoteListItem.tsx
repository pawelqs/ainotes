import { cn } from '@/lib/utils';
import type { NoteSummaryDTO } from '@/types';

interface NoteListItemProps {
  note: NoteSummaryDTO;
  isSelected: boolean;
  onClick: () => void;
}

/**
 * Individual note item in the notes list
 * Displays note title and last updated time
 */
export default function NoteListItem({
  note,
  isSelected,
  onClick,
}: NoteListItemProps) {
  const formattedDate = new Date(note.updated_at).toLocaleDateString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full p-3 text-left rounded-lg transition-colors',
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
  );
}

