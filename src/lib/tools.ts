import type { Tool } from '@/types';

/**
 * Tool definitions for the AI agent
 * These tools allow the agent to interact with the application's API
 */

/**
 * Returns all available tool definitions in OpenRouter-compatible format
 */
export function getToolDefinitions(): Tool[] {
  return [
    {
      type: 'function',
      function: {
        name: 'add_text_to_note',
        description: 'Adds text to the end of the currently active note. Use this when the user wants to append content to their note.',
        parameters: {
          type: 'object',
          properties: {
            text_to_add: {
              type: 'string',
              description: 'The text content to add to the end of the note',
            },
          },
          required: ['text_to_add'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'replace_note_content',
        description: 'Replaces the entire content and title of the currently active note. Use this when the user wants to completely rewrite or restructure their note.',
        parameters: {
          type: 'object',
          properties: {
            new_title: {
              type: 'string',
              description: 'The new title for the note',
            },
            new_content: {
              type: 'string',
              description: 'The complete new content for the note',
            },
          },
          required: ['new_title', 'new_content'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'undo_last_ai_edit',
        description: 'Undoes the last AI-made change to the note, restoring the previous content. Use this when the user wants to revert the last modification.',
        parameters: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'update_profile',
        description: 'Updates the user\'s AI configuration settings (model name and/or temperature). Use this when the user wants to change which AI model to use or adjust the creativity/randomness level.',
        parameters: {
          type: 'object',
          properties: {
            llm_name: {
              type: 'string',
              description: 'The name of the LLM model to use (e.g., "anthropic/claude-4.5-sonnet"). Use find_model tool first if the user provides an approximate name.',
            },
            llm_temperature: {
              type: 'number',
              description: 'Temperature value between 0.0 and 2.0. Lower values (0.0-0.5) make output more focused and deterministic. Higher values (1.0-2.0) make output more creative and varied.',
              minimum: 0.0,
              maximum: 2.0,
            },
          },
          required: [],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'find_model',
        description: 'Finds the correct model identifier based on an approximate or informal model name provided by the user. Use this before calling update_profile when the user specifies a model name that might not be exact.',
        parameters: {
          type: 'object',
          properties: {
            approx_model_name: {
              type: 'string',
              description: 'The approximate or informal model name provided by the user (e.g., "gpt4", "claude", "gemini")',
            },
          },
          required: ['approx_model_name'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'create_new_note',
        description: 'Creates a new empty note. Use this when the user wants to start a fresh note.',
        parameters: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'delete_note',
        description: 'Deletes the currently active note permanently. Use this when the user explicitly wants to remove the current note. This action cannot be undone.',
        parameters: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'summarize_conversation',
        description: 'Generates a summary of the conversation so far and stores it for context in future messages. Use this when the user explicitly asks for a conversation summary, or when the conversation is getting long and context needs to be preserved.',
        parameters: {
          type: 'object',
          properties: {},
          required: [],
        },
      },
    },
  ];
}

/**
 * Type guard to check if a tool name is valid
 */
export function isValidToolName(name: string): boolean {
  const validNames = [
    'add_text_to_note',
    'replace_note_content',
    'undo_last_ai_edit',
    'update_profile',
    'find_model',
    'create_new_note',
    'delete_note',
    'summarize_conversation',
  ];
  return validNames.includes(name);
}

