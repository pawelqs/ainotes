import { useState, useEffect, useCallback } from 'react';
import { toast, Toaster } from 'sonner';
import NotesListPanel from '@/components/NotesListPanel';
import NoteEditorPanel from '@/components/NoteEditorPanel';
import ChatPanel from '@/components/ChatPanel';
import DeleteConfirmationDialog from '@/components/DeleteConfirmationDialog';
import AISettingsDialog from '@/components/AISettingsDialog';
import { useNotes } from '@/components/hooks/useNotes';
import { useProfile } from '@/components/hooks/useProfile';
import { useSpeechRecognition } from '@/components/hooks/useSpeechRecognition';
import { useChat } from '@/components/hooks/useChat';
import type { UpdateProfileCommand } from '@/types';

/**
 * Main notes view component
 * Manages the three-panel layout and global state
 */
export default function NotesView() {
  const {
    notes,
    activeNote,
    isLoading: notesLoading,
    error: notesError,
    noteIdToDelete,
    selectNote,
    createNewNote,
    updateActiveNoteTitle,
    updateActiveNoteContent,
    saveActiveNote,
    requestDeleteNote,
    confirmDeleteNote,
    cancelDelete,
    undoLastAIEdit,
  } = useNotes();

  const { profile, updateProfile } = useProfile();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Speech recognition hook
  const { isRecording, startRecording, stopRecording } = useSpeechRecognition();

  // Chat hook - handles AI interactions
  const { messages, isLoading: chatLoading, sendMessage } = useChat({
    onAIResponse: (content) => {
      if (activeNote) {
        updateActiveNoteContent(activeNote.content + content, true);
      }
    },
  });

  // Handle errors
  useEffect(() => {
    if (notesError) {
      toast.error(notesError.error.message);
    }
  }, [notesError]);

  // Handler functions
  const handleCreateNewNote = useCallback(async () => {
    const noteId = await createNewNote();
    if (noteId) {
      toast.success('Utworzono nową notatkę');
    }
  }, [createNewNote]);

  const handleCopy = useCallback(async () => {
    if (!activeNote) return;
    try {
      await navigator.clipboard.writeText(activeNote.content);
      toast.success('Skopiowano do schowka');
    } catch {
      toast.error('Nie udało się skopiować');
    }
  }, [activeNote]);

  const handleDelete = useCallback(() => {
    if (!activeNote) return;
    requestDeleteNote(activeNote.note_id);
  }, [activeNote, requestDeleteNote]);

  const handleConfirmDelete = useCallback(async () => {
    await confirmDeleteNote();
    toast.success('Notatka usunięta');
  }, [confirmDeleteNote]);

  const handleUndo = useCallback(async () => {
    await undoLastAIEdit();
    toast.success('Cofnięto ostatnią zmianę AI');
  }, [undoLastAIEdit]);

  const handleSendMessage = useCallback((content: string) => {
    sendMessage(content);
  }, [sendMessage]);

  const handleUpdateProfile = useCallback(async (data: UpdateProfileCommand) => {
    await updateProfile(data);
    toast.success('Ustawienia AI zaktualizowane');
  }, [updateProfile]);

  const handleStartRecording = useCallback(() => {
    try {
      startRecording((audioBlob) => {
        // Send audio to chat (will be mocked)
        sendMessage(audioBlob);
      });
    } catch (error) {
      toast.error('Nie udało się rozpocząć nagrywania');
    }
  }, [startRecording, sendMessage]);

  const handleStopRecording = useCallback(() => {
    stopRecording();
  }, [stopRecording]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+S - Save note
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        if (activeNote?.isDirty) {
          saveActiveNote();
          toast.success('Notatka zapisana');
        }
      }
      
      // Ctrl+M - Toggle microphone recording
      if (e.ctrlKey && e.key === 'm') {
        e.preventDefault();
        if (isRecording) {
          handleStopRecording();
        } else {
          handleStartRecording();
        }
      }

      // Ctrl+N - Create new note
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        handleCreateNewNote();
      }

      // Ctrl+, - Open settings
      if (e.ctrlKey && e.key === ',') {
        e.preventDefault();
        setIsSettingsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeNote, saveActiveNote, isRecording, handleStartRecording, handleStopRecording, handleCreateNewNote]);

  return (
    <div className="h-screen w-screen grid grid-cols-[300px_1fr_350px] gap-0 bg-background">
      {/* Left Panel - Notes List */}
      <div className="border-r border-border">
        <NotesListPanel
          notes={notes}
          activeNoteId={activeNote?.note_id || null}
          onSelectNote={selectNote}
          onCreateNewNote={handleCreateNewNote}
          onDeleteNote={requestDeleteNote}
          isLoading={notesLoading}
          onSettingsClick={() => setIsSettingsOpen(true)}
        />
      </div>

      {/* Center Panel - Note Editor */}
      <div className="border-r border-border relative">
        <NoteEditorPanel
          activeNote={activeNote}
          onTitleChange={updateActiveNoteTitle}
          onContentChange={(content) => updateActiveNoteContent(content, false)}
          onSave={saveActiveNote}
          onCopy={handleCopy}
          onDelete={handleDelete}
          onUndo={handleUndo}
          isRecording={isRecording}
          onStartRecording={handleStartRecording}
          onStopRecording={handleStopRecording}
          onMicrophoneDoubleClick={() => setIsSettingsOpen(true)}
        />
      </div>

      {/* Right Panel - Chat */}
      <div>
        <ChatPanel
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={chatLoading}
        />
      </div>

      {/* Toast notifications */}
      <Toaster position="top-right" />

      {/* Delete confirmation dialog */}
      <DeleteConfirmationDialog
        isOpen={!!noteIdToDelete}
        onOpenChange={(open) => !open && cancelDelete()}
        onConfirm={handleConfirmDelete}
        noteTitle={notes.find((n) => n.note_id === noteIdToDelete)?.title}
      />

      {/* AI Settings dialog */}
      <AISettingsDialog
        profile={profile}
        isOpen={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
        onSave={handleUpdateProfile}
      />
    </div>
  );
}

