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
import { useAgent } from '@/components/hooks/useAgent';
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

  // Agent hook - handles AI interactions with tool execution
  const { messages, isLoading: chatLoading, sendMessage } = useAgent({
    createNewNote: async () => {
      const noteId = await createNewNote();
      return noteId;
    },
    saveActiveNote: async (forcedTitle?: string, forcedContent?: string) => {
      await saveActiveNote(forcedTitle, forcedContent);
    },
    deleteActiveNote: async () => {
      if (activeNote) {
        await confirmDeleteNote();
      }
    },
    undoLastEdit: async () => {
      await undoLastAIEdit();
    },
    updateNoteContent: (content: string) => {
      updateActiveNoteContent(content, true);
    },
    updateNoteTitle: (title: string) => {
      updateActiveNoteTitle(title);
    },
    getActiveNote: () => activeNote,
    updateProfile: async (llm_name?: string, llm_temperature?: number) => {
      const command: UpdateProfileCommand = {};
      if (llm_name) command.llm_name = llm_name;
      if (llm_temperature !== undefined) command.llm_temperature = llm_temperature;
      await updateProfile(command);
    },
    recognizeModel: async (approxName: string) => {
      // Call LLM service to recognize model
      // For now, we'll use a simple implementation
      const supportedModels = [
        'anthropic/claude-4.5-sonnet',
        'google/gemini-pro-2.5',
        'meta-llama/llama-3-70b-instruct',
        'openai/gpt-4o',
      ];
      
      const lowerApprox = approxName.toLowerCase();
      const match = supportedModels.find(model => 
        model.toLowerCase().includes(lowerApprox) ||
        lowerApprox.includes(model.split('/')[1]?.toLowerCase() || '')
      );
      
      return match || supportedModels[0];
    },
    onError: (error: string) => {
      toast.error(`Agent error: ${error}`);
    },
  });

  // Speech recognition hook - handles audio recording
  const { isRecording, startRecording, stopRecording } = useSpeechRecognition((audioBlob) => {
    // Send recorded audio to chat agent
    sendMessage(audioBlob);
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

  const handleStartRecording = useCallback(async () => {
    try {
      await startRecording();
    } catch (error) {
      toast.error('Nie udało się rozpocząć nagrywania');
    }
  }, [startRecording]);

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
    <div className="h-screen w-screen grid grid-cols-[300px_1fr_350px] gap-0 bg-background overflow-hidden">
      {/* Left Panel - Notes List */}
      <div className="border-r border-border h-full overflow-hidden">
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
      <div className="border-r border-border h-full overflow-hidden relative">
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
      <div className="h-full overflow-hidden">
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

