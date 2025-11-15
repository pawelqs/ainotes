import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface DeleteConfirmationDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onConfirm: () => void;
  noteTitle?: string;
}

/**
 * Confirmation dialog for deleting a note
 * Prevents accidental deletions
 */
export default function DeleteConfirmationDialog({
  isOpen,
  onOpenChange,
  onConfirm,
  noteTitle,
}: DeleteConfirmationDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Czy na pewno chcesz usunąć notatkę?</AlertDialogTitle>
          <AlertDialogDescription>
            {noteTitle ? (
              <>
                Usuwasz notatkę: <strong>{noteTitle}</strong>
                <br />
                Ta operacja jest nieodwracalna.
              </>
            ) : (
              'Ta operacja jest nieodwracalna.'
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Anuluj</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Usuń</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

