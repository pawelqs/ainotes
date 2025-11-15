import { Button } from '@/components/ui/button';
import { Copy, Trash2, Undo, Loader2 } from 'lucide-react';

interface ActionButtonsProps {
  onCopy: () => void;
  onDelete: () => void;
  onUndo: () => void;
  canUndo: boolean;
  isSaving: boolean;
}

/**
 * Action buttons for note operations
 * Copy, Delete, and Undo buttons
 */
export default function ActionButtons({
  onCopy,
  onDelete,
  onUndo,
  canUndo,
  isSaving,
}: ActionButtonsProps) {
  return (
    <div className="flex gap-2" role="toolbar" aria-label="Akcje notatki">
      <Button
        variant="outline"
        size="sm"
        onClick={onCopy}
        disabled={isSaving}
        aria-label="Kopiuj treść notatki do schowka"
      >
        <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
        Kopiuj
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={onDelete}
        disabled={isSaving}
        aria-label="Usuń notatkę"
      >
        <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
        Usuń
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={onUndo}
        disabled={!canUndo || isSaving}
        aria-label="Cofnij ostatnią zmianę AI"
        aria-disabled={!canUndo || isSaving}
      >
        <Undo className="mr-2 h-4 w-4" aria-hidden="true" />
        Cofnij
      </Button>
      {isSaving && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground ml-auto" role="status" aria-live="polite">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Zapisywanie...
        </div>
      )}
    </div>
  );
}

