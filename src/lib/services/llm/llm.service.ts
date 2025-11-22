import type { Message, Tool } from '@/types';

/**
 * Abstract base class for Large Language Model services
 * 
 * This class defines a standard interface for interacting with LLMs.
 * All concrete implementations must extend this class and implement
 * the defined abstract methods.
 * 
 * The service provides four core capabilities:
 * - Speech-to-text transcription
 * - Streaming text generation from conversation messages
 * - Streaming with tool support for function calling
 * - Model name recognition/normalization
 */
export abstract class LLMService {
  /**
   * Transcribes audio data to text using speech recognition
   * 
   * @param audio - Audio data as Buffer (Node.js) or Blob (Browser)
   * @returns Promise resolving to the transcribed text
   * @throws Error if transcription fails or audio format is invalid
   */
  abstract speechToText(audio: Buffer | Blob): Promise<string>;

  /**
   * Sends a conversation to the LLM and streams back the response
   * 
   * @param messages - Array of conversation messages with role and content
   * @param model - Optional specific model identifier to use
   * @param temperature - Optional temperature value (0.0-2.0) controlling randomness
   * @returns AsyncGenerator yielding text chunks as they arrive
   * @throws Error if the API request fails or model is unavailable
   */
  abstract sendMessages(
    messages: Message[],
    model?: string,
    temperature?: number
  ): AsyncGenerator<string>;

  /**
   * Sends a conversation to the LLM with tool support (non-streaming)
   * 
   * This method is used when the LLM needs access to tools/functions.
   * The response may contain either text content or tool calls.
   * 
   * @param messages - Array of conversation messages with role and content
   * @param tools - Array of tool definitions available to the LLM
   * @param model - Optional specific model identifier to use
   * @param temperature - Optional temperature value (0.0-2.0) controlling randomness
   * @returns Promise resolving to the LLM response (text or tool calls)
   * @throws Error if the API request fails or model is unavailable
   */
  abstract sendMessagesWithTools(
    messages: Message[],
    tools: Tool[],
    model?: string,
    temperature?: number
  ): Promise<LLMResponse>;

  /**
   * Recognizes and normalizes an approximate model name to a supported model identifier
   * 
   * This method takes a potentially imprecise or informal model name and returns
   * the exact model identifier from the supported models list.
   * 
   * @param approx_model_name - User-provided model name (may be approximate)
   * @returns Promise resolving to the recognized model identifier
   * @throws Error if model recognition fails or no match is found
   */
  abstract recognizeModel(approx_model_name: string): Promise<string>;
}

/**
 * Response from LLM that may contain text or tool calls
 */
export interface LLMResponse {
  /** Text content from the assistant (if any) */
  content?: string;
  /** Tool calls requested by the assistant (if any) */
  tool_calls?: Array<{
    id: string;
    type: 'function';
    function: {
      name: string;
      arguments: string;
    };
  }>;
  /** Whether the response is complete or expects tool results */
  finish_reason: 'stop' | 'tool_calls' | 'length' | 'content_filter' | 'error';
}

