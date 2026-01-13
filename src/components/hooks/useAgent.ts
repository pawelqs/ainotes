import { useState, useCallback, useRef } from 'react';
import type { Message, Tool, NoteDTO } from '@/types';
import type { LLMResponse } from '@/lib/services/llm/llm.service';
import { getToolDefinitions } from '@/lib/tools';
import { buildSystemPrompt } from '@/lib/prompts';

/**
 * Tool execution callbacks passed from NotesView
 */
interface AgentToolCallbacks {
  createNewNote: () => Promise<string | null>;
  saveActiveNote: (forcedTitle?: string, forcedContent?: string) => Promise<void>;
  deleteActiveNote: () => Promise<void>;
  undoLastEdit: () => Promise<void>;
  updateNoteContent: (content: string) => void;
  updateNoteTitle: (title: string) => void;
  getActiveNote: () => NoteDTO | null;
  updateProfile: (llm_name?: string, llm_temperature?: number) => Promise<void>;
  recognizeModel: (approxName: string) => Promise<string>;
}

interface UseAgentOptions extends AgentToolCallbacks {
  onError?: (error: string) => void;
}

/**
 * Agent status states
 */
type AgentStatus = 'idle' | 'thinking' | 'executing_tool' | 'error';

/**
 * Custom hook for managing AI agent interactions
 * 
 * This hook implements the agentic loop pattern:
 * 1. User sends message
 * 2. Agent processes message with context (system prompt + conversation history)
 * 3. Agent may request tool execution
 * 4. Tool results are sent back to agent
 * 5. Process repeats until agent provides final text response
 * 6. Response is used to update the note
 */
export function useAgent(options: UseAgentOptions) {
  const {
    createNewNote,
    saveActiveNote,
    deleteActiveNote,
    undoLastEdit,
    updateNoteContent,
    updateNoteTitle,
    getActiveNote,
    updateProfile,
    recognizeModel,
    onError,
  } = options;

  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<AgentStatus>('idle');
  const [conversationSummary, setConversationSummary] = useState<string>('');
  
  // Store profile settings (will be fetched from API)
  const profileRef = useRef<{ llm_name: string; llm_temperature: number } | null>(null);

  /**
   * Fetch user profile for LLM configuration
   */
  const fetchProfile = useCallback(async () => {
    if (profileRef.current) return profileRef.current;

    try {
      const response = await fetch('/api/profile');
      if (!response.ok) throw new Error('Failed to fetch profile');
      
      const data = await response.json();
      profileRef.current = {
        llm_name: data.data.llm_name,
        llm_temperature: data.data.llm_temperature,
      };
      return profileRef.current;
    } catch (error) {
      console.error('Error fetching profile:', error);
      // Fallback to defaults
      return { llm_name: 'anthropic/claude-4.5-sonnet', llm_temperature: 1.0 };
    }
  }, []);

  /**
   * Execute a tool requested by the agent
   */
  const executeTool = useCallback(
    async (toolName: string, args: Record<string, unknown>): Promise<{ success: boolean; data?: unknown; error?: string }> => {
      setStatus('executing_tool');

      try {
        switch (toolName) {
          case 'add_text_to_note': {
            const activeNote = getActiveNote();
            if (!activeNote) {
              console.log('[useAgent] add_text_to_note: No active note');
              return { success: false, error: 'No active note' };
            }
            console.log('[useAgent] add_text_to_note: Active note content length:', activeNote.content.length);
            console.log('[useAgent] add_text_to_note: Active note ID:', activeNote.note_id);
            const textToAdd = args.text_to_add as string;
            console.log('[useAgent] add_text_to_note: Text to add length:', textToAdd.length);
            const updatedContent = activeNote.content + '\n\n' + textToAdd;
            console.log('[useAgent] add_text_to_note: Updated content length:', updatedContent.length);
            updateNoteContent(updatedContent);
            // Pass the new content directly to saveActiveNote to bypass async state issues
            await saveActiveNote(undefined, updatedContent);
            console.log('[useAgent] add_text_to_note: Note saved');
            return { success: true, data: { message: 'Text added to note' } };
          }

          case 'replace_note_content': {
            const activeNote = getActiveNote();
            if (!activeNote) {
              console.error('[useAgent] replace_note_content: No active note');
              return { success: false, error: 'No active note' };
            }
            console.log('[useAgent] replace_note_content: Active note ID:', activeNote.note_id);
            const newTitle = args.new_title as string;
            const newContent = args.new_content as string;
            console.log('[useAgent] replace_note_content: New title:', newTitle);
            console.log('[useAgent] replace_note_content: New content length:', newContent.length);
            updateNoteTitle(newTitle);
            updateNoteContent(newContent);
            console.log('[useAgent] replace_note_content: About to call saveActiveNote()');
            // Pass both new title and content directly to bypass async state issues
            await saveActiveNote(newTitle, newContent);
            console.log('[useAgent] replace_note_content: saveActiveNote() completed');
            return { success: true, data: { message: 'Note content replaced' } };
          }

          case 'undo_last_ai_edit': {
            await undoLastEdit();
            return { success: true, data: { message: 'Last edit undone' } };
          }

          case 'update_profile': {
            const llm_name = args.llm_name as string | undefined;
            const llm_temperature = args.llm_temperature as number | undefined;
            await updateProfile(llm_name, llm_temperature);
            // Update cached profile
            if (profileRef.current) {
              if (llm_name) profileRef.current.llm_name = llm_name;
              if (llm_temperature !== undefined) profileRef.current.llm_temperature = llm_temperature;
            }
            return { success: true, data: { message: 'Profile updated' } };
          }

          case 'find_model': {
            const approxName = args.approx_model_name as string;
            const modelName = await recognizeModel(approxName);
            return { success: true, data: { model_name: modelName } };
          }

          case 'create_new_note': {
            const noteId = await createNewNote();
            if (noteId) {
              return { success: true, data: { note_id: noteId } };
            }
            return { success: false, error: 'Failed to create note' };
          }

          case 'delete_note': {
            await deleteActiveNote();
            return { success: true, data: { message: 'Note deleted' } };
          }

          case 'summarize_conversation': {
            // Generate conversation summary by asking LLM
            const summaryMessages: Message[] = [
              {
                id: 'summary-system',
                role: 'system',
                content: 'You are a conversation summarizer. Create a concise summary of the following conversation, capturing key points, decisions, and context. Keep it under 500 words.',
                timestamp: new Date().toISOString(),
              },
              {
                id: 'summary-user',
                role: 'user',
                content: `Please summarize this conversation:\n\n${messages.map(m => `${m.role}: ${m.content}`).join('\n\n')}`,
                timestamp: new Date().toISOString(),
              },
            ];

            const profile = await fetchProfile();
            const response = await fetch('/api/llm', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                messages: summaryMessages,
                tools: [{ type: 'function', function: { name: 'dummy', description: 'dummy', parameters: {} } }],
                model: profile.llm_name,
                temperature: 0.3,
              }),
            });

            if (!response.ok) {
              return { success: false, error: 'Failed to generate summary' };
            }

            const data = await response.json() as LLMResponse;
            const summary = data.content || '';
            setConversationSummary(summary);
            return { success: true, data: { summary } };
          }

          default:
            return { success: false, error: `Unknown tool: ${toolName}` };
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: message };
      }
    },
    [
      getActiveNote,
      updateNoteContent,
      updateNoteTitle,
      saveActiveNote,
      undoLastEdit,
      updateProfile,
      recognizeModel,
      createNewNote,
      deleteActiveNote,
      messages,
      fetchProfile,
    ]
  );

  /**
   * Agentic loop: call LLM, execute tools, repeat until final response
   * Updates messages state directly for real-time UI updates
   */
  const agenticLoop = useCallback(
    async (
      tools: Tool[], 
      model: string, 
      temperature: number
    ): Promise<void> => {
      const maxIterations = 10;
      let iteration = 0;

      while (iteration < maxIterations) {
        iteration++;

        // Get current messages for this iteration
        const currentMessages = await new Promise<Message[]>((resolve) => {
          setMessages((prev) => {
            resolve(prev);
            return prev;
          });
        });

        // Get current active note (might have changed after tool execution)
        const activeNote = getActiveNote();
        
        // Regenerate system prompt with current note content
        const systemPrompt = buildSystemPrompt(
          activeNote?.content || '',
          conversationSummary
        );
        
        console.log(`[Agent] Iteration ${iteration}: Regenerated system prompt with note content length:`, activeNote?.content.length || 0);

        // Prepend system message (not stored in state, only sent to LLM)
        const messagesWithSystem: Message[] = [
          {
            id: 'system',
            role: 'system',
            content: systemPrompt,
            timestamp: new Date().toISOString(),
          },
          ...currentMessages,
        ];

        // Call LLM via proxy
        const response = await fetch('/api/llm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: messagesWithSystem,
            tools,
            model,
            temperature,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error?.message || 'LLM request failed');
        }

        const llmResponse = await response.json() as LLMResponse;

        // If LLM wants to call tools
        if (llmResponse.finish_reason === 'tool_calls' && llmResponse.tool_calls) {
          console.log('[Agent] Tool calls:', llmResponse.tool_calls.map(tc => tc.function.name));
          
          // Add assistant message with content (if provided)
          if (llmResponse.content && llmResponse.content.trim() !== '') {
            const assistantToolMsg: Message = {
              id: crypto.randomUUID(),
              role: 'assistant',
              content: llmResponse.content,
              timestamp: new Date().toISOString(),
            };
            setMessages((prev) => [...prev, assistantToolMsg]);
            console.log('[Agent] Assistant message (with tool call):', llmResponse.content);
          }

          // Execute all tool calls and add their results
          for (const toolCall of llmResponse.tool_calls) {
            const args = JSON.parse(toolCall.function.arguments);
            console.log(`[Agent] Executing tool "${toolCall.function.name}" with args:`, args);
            const result = await executeTool(toolCall.function.name, args);
            console.log(`[Agent] Tool "${toolCall.function.name}" result:`, result);
            
            // Add tool result message to chat
            const toolMessage: Message = {
              id: crypto.randomUUID(),
              role: 'tool',
              content: `Tool "${toolCall.function.name}" executed. Result: ${JSON.stringify(result)}`,
              timestamp: new Date().toISOString(),
            };
            setMessages((prev) => [...prev, toolMessage]);
          }

          // Continue loop
          continue;
        }

        // Final text response
        if (llmResponse.content) {
          console.log('[Agent] Final response:', llmResponse.content);
          const assistantMessage: Message = {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: llmResponse.content,
            timestamp: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, assistantMessage]);
          return;
        }

        throw new Error('LLM returned empty response');
      }

      throw new Error('Maximum iteration limit reached');
    },
    [executeTool, getActiveNote, conversationSummary]
  );

  /**
   * Send message to agent (text or audio)
   */
  const sendMessage = useCallback(
    async (data: string | Blob) => {
      setStatus('thinking');

      try {
        let userContent: string;

        // Handle audio blob - transcribe it first
        if (data instanceof Blob) {
          const formData = new FormData();
          formData.append('audio', data);

          const transcribeResponse = await fetch('/api/transcribe', {
            method: 'POST',
            body: formData,
          });

          if (!transcribeResponse.ok) {
            throw new Error('Transcription failed');
          }

          const transcribeData = await transcribeResponse.json();
          userContent = transcribeData.data.text;
        } else {
          userContent = data;
        }

        // Add user message to chat
        const userMessage: Message = {
          id: crypto.randomUUID(),
          role: 'user',
          content: userContent,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, userMessage]);

        console.log('[Agent] User message:', userContent);

        // Get profile
        const profile = await fetchProfile();

        // Get tool definitions
        const tools = getToolDefinitions();

        // Run agentic loop (it will update messages state directly and regenerate system prompt each iteration)
        await agenticLoop(
          tools,
          profile.llm_name,
          profile.llm_temperature
        );

        setStatus('idle');
      } catch (error) {
        console.error('Error in agent:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setStatus('error');
        if (onError) {
          onError(errorMessage);
        }
      }
    },
    [messages, conversationSummary, getActiveNote, fetchProfile, agenticLoop, onError]
  );

  return {
    messages,
    status,
    isLoading: status === 'thinking' || status === 'executing_tool',
    sendMessage,
  };
}

