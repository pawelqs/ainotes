import { OpenRouter } from '@openrouter/sdk';
import type { Message, Tool } from '@/types';
import { LLMService, type LLMResponse } from './llm.service';

/**
 * Supported chat models with their OpenRouter identifiers
 * The first model in the list is used as the default
 */
export const SUPPORTED_MODELS = [
  'anthropic/claude-4.5-sonnet',
  'google/gemini-pro-2.5',
  'meta-llama/llama-3-70b-instruct',
  'openai/gpt-4o',
] as const;

/**
 * Default model used when no specific model is provided
 */
const DEFAULT_MODEL = SUPPORTED_MODELS[0];

/**
 * Default temperature for text generation
 */
const DEFAULT_TEMPERATURE = 1.0;

/**
 * Model used for model name recognition (fast and efficient)
 */
const RECOGNITION_MODEL = 'anthropic/claude-4.5-haiku';

/**
 * OpenRouter implementation of the LLM service
 * 
 * This service uses the OpenRouter platform to provide access to
 * multiple state-of-the-art language models for text and audio processing.
 * 
 * @requires OPENROUTER_API_KEY environment variable
 */
export class OpenRouterService extends LLMService {
  private readonly client: OpenRouter;
  private readonly apiKey: string;

  /**
   * Creates a new OpenRouterService instance
   * 
   * @param apiKey - OpenRouter API key (from OPENROUTER_API_KEY env variable)
   * @throws Error if API key is not provided
   */
  constructor(apiKey: string) {
    super();

    if (!apiKey || apiKey.trim() === '') {
      throw new Error('OpenRouter API key is required');
    }

    this.apiKey = apiKey;
    this.client = new OpenRouter({
      apiKey: this.apiKey,
    });
  }

  /**
   * Transcribes audio data to text using Google Gemini via OpenRouter
   * 
   * Note: Uses OpenRouter REST API directly as the SDK does not support audio transcription.
   * The audio is encoded to base64 and sent as input_audio content type.
   * 
   * @param audio - Audio data as Buffer (Node.js) or Blob (Browser)
   * @returns Promise resolving to the transcribed text
   * @throws Error if transcription fails or audio format is invalid
   */
  async speechToText(audio: Buffer | Blob): Promise<string> {
    try {
      // Convert audio to base64
      let base64Audio: string;
      let audioFormat = 'wav';
      
      if (Buffer.isBuffer(audio)) {
        // Handle Node.js Buffer
        base64Audio = audio.toString('base64');
      } else {
        // Handle Browser Blob
        const arrayBuffer = await audio.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        base64Audio = buffer.toString('base64');
        
        // Determine audio format from Blob type
        if (audio.type) {
          const formatMatch = audio.type.match(/audio\/(\w+)/);
          if (formatMatch) {
            audioFormat = formatMatch[1];
          }
        }
      }

      // Make direct REST API call to OpenRouter
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-audio-preview',
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: 'Please return the text of the audio file. Do not add anything else. It is most likely in Polish or in English.',
                },
                {
                  type: 'input_audio',
                  input_audio: {
                    data: base64Audio,
                    format: audioFormat,
                  },
                },
              ],
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      const transcribedText = data.choices?.[0]?.message?.content;
      
      if (!transcribedText) {
        throw new Error('No transcription text returned from API');
      }

      // Handle content as string or extract text from array format
      if (typeof transcribedText === 'string') {
        return transcribedText.trim();
      }

      throw new Error('Unexpected response format: content is not a string');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Speech-to-text transcription failed:', message);
      throw new Error(`Failed to transcribe audio: ${message}`);
    }
  }

  /**
   * Sends a conversation to the LLM and streams back the response
   * 
   * @param messages - Array of conversation messages with role and content
   * @param model - Optional specific model identifier (defaults to DEFAULT_MODEL)
   * @param temperature - Optional temperature value (defaults to DEFAULT_TEMPERATURE)
   * @returns AsyncGenerator yielding text chunks as they arrive
   * @throws Error if the API request fails or model is unavailable
   */
  async *sendMessages(
    messages: Message[],
    model: string = DEFAULT_MODEL,
    temperature: number = DEFAULT_TEMPERATURE
  ): AsyncGenerator<string> {
    // Validate input
    if (!messages || messages.length === 0) {
      throw new Error('Messages array cannot be empty');
    }

    // Validate temperature range
    if (temperature < 0.0 || temperature > 2.0) {
      throw new Error('Temperature must be between 0.0 and 2.0');
    }

    try {
      // Convert Message type to OpenRouter format (without id and timestamp)
      // Filter out 'tool' role messages for streaming (not supported in streaming mode)
      const apiMessages = messages
        .filter(msg => msg.role !== 'tool')
        .map(msg => ({
          role: msg.role as 'user' | 'assistant' | 'system',
          content: msg.content,
        }));

      const stream = await this.client.chat.send({
        model: model,
        messages: apiMessages,
        temperature: temperature,
        stream: true,
      });

      for await (const chunk of stream) {
        const content = chunk.choices?.[0]?.delta?.content;
        if (content) {
          yield content;
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Streaming message generation failed:', message);
      throw new Error(`Failed to generate response: ${message}`);
    }
  }

  /**
   * Sends a conversation to the LLM with tool support (non-streaming)
   * 
   * This method enables the LLM to call functions/tools defined in the tools array.
   * The response may contain text content, tool calls, or both.
   * 
   * @param messages - Array of conversation messages with role and content
   * @param tools - Array of tool definitions available to the LLM
   * @param model - Optional specific model identifier (defaults to DEFAULT_MODEL)
   * @param temperature - Optional temperature value (defaults to DEFAULT_TEMPERATURE)
   * @returns Promise resolving to LLM response with content and/or tool calls
   * @throws Error if the API request fails or model is unavailable
   */
  async sendMessagesWithTools(
    messages: Message[],
    tools: Tool[],
    model: string = DEFAULT_MODEL,
    temperature: number = DEFAULT_TEMPERATURE
  ): Promise<LLMResponse> {
    // Validate input
    if (!messages || messages.length === 0) {
      throw new Error('Messages array cannot be empty');
    }

    if (!tools || tools.length === 0) {
      throw new Error('Tools array cannot be empty when using tool mode');
    }

    // Validate temperature range
    if (temperature < 0.0 || temperature > 2.0) {
      throw new Error('Temperature must be between 0.0 and 2.0');
    }

    try {
      // Convert Message type to OpenRouter format
      // For tool calls, we need to properly format tool response messages
      const apiMessages = messages.map(msg => {
        if (msg.role === 'tool') {
          // Tool responses need special formatting for OpenRouter
          return {
            role: 'user' as const,
            content: `Tool result: ${msg.content}`,
          };
        }
        return {
          role: msg.role as 'user' | 'assistant' | 'system',
          content: msg.content,
        };
      });

      // Use direct REST API call instead of SDK to handle response variations
      // The SDK has strict Zod validation that fails when API omits optional fields like 'arguments'
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model,
          messages: apiMessages,
          temperature: temperature,
          tools: tools,
          stream: false,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      console.log('[OpenRouter] Raw API response:', JSON.stringify(data, null, 2));

      const choice = data.choices?.[0];
      if (!choice) {
        throw new Error('No response choices returned from API');
      }

      const message = choice.message;
      const finishReason = choice.finish_reason || 'stop';

      console.log('[OpenRouter] Finish reason:', finishReason);
      console.log('[OpenRouter] Message:', JSON.stringify(message, null, 2));

      // Normalize finish reason to expected values
      let normalizedFinishReason: LLMResponse['finish_reason'];
      if (finishReason === 'tool_calls' || finishReason === 'tool_use') {
        normalizedFinishReason = 'tool_calls';
      } else if (finishReason === 'length' || finishReason === 'max_tokens') {
        normalizedFinishReason = 'length';
      } else if (finishReason === 'content_filter') {
        normalizedFinishReason = 'content_filter';
      } else if (finishReason === 'error') {
        normalizedFinishReason = 'error';
      } else {
        // Default to 'stop' for any unknown finish reason
        normalizedFinishReason = 'stop';
      }

      // Normalize tool calls - some models may omit the arguments field
      // Ensure arguments is always a string (default to '{}' for functions with no parameters)
      const normalizedToolCalls = message.tool_calls?.map((tc: any) => ({
        id: tc.id,
        type: tc.type,
        function: {
          name: tc.function.name,
          arguments: tc.function.arguments || '{}',
        },
      }));

      // Build response object
      const llmResponse: LLMResponse = {
        content: typeof message.content === 'string' ? message.content : (message.content === null ? undefined : message.content),
        tool_calls: normalizedToolCalls,
        finish_reason: normalizedFinishReason,
      };

      console.log('[OpenRouter] Normalized response:', JSON.stringify(llmResponse, null, 2));

      return llmResponse;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Tool-enabled message generation failed:', message);
      console.error('Full error:', error);
      throw new Error(`Failed to generate response with tools: ${message}`);
    }
  }

  /**
   * Recognizes and normalizes an approximate model name to a supported model identifier
   * 
   * Uses a fast LLM (claude-4.5-haiku) to classify the user's input against
   * the list of supported models.
   * 
   * @param approx_model_name - User-provided model name (may be approximate)
   * @returns Promise resolving to the recognized model identifier
   * @throws Error if model recognition fails or no match is found
   */
  async recognizeModel(approx_model_name: string): Promise<string> {
    if (!approx_model_name || approx_model_name.trim() === '') {
      throw new Error('Model name cannot be empty');
    }

    // Check for exact match first (optimization)
    const exactMatch = SUPPORTED_MODELS.find(
      model => model.toLowerCase() === approx_model_name.toLowerCase()
    );
    if (exactMatch) {
      return exactMatch;
    }

    try {
      // Construct the classification prompt
      const systemPrompt = `You are a model name classifier. Your task is to match user input to one of the supported models.

Supported models:
${SUPPORTED_MODELS.map((model, index) => `${index + 1}. ${model}`).join('\n')}

Rules:
- Return ONLY the exact model identifier from the list above
- Choose the best match based on the user's input
- If the input clearly matches a model, return it
- If uncertain, return the default model: ${DEFAULT_MODEL}
- Do not include any explanation or additional text`;

      const userPrompt = `Model name: ${approx_model_name}`;

      const response = await this.client.chat.send({
        model: RECOGNITION_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.0, // Deterministic output
        stream: false,
      });

      const messageContent = response.choices?.[0]?.message?.content;
      
      // Handle content as string or array
      const recognizedModel = typeof messageContent === 'string' 
        ? messageContent.trim() 
        : undefined;

      if (!recognizedModel) {
        console.warn('Model recognition returned empty response, using default model');
        return DEFAULT_MODEL;
      }

      // Verify that the returned model is in our supported list
      const validModel = SUPPORTED_MODELS.find(
        model => model.toLowerCase() === recognizedModel.toLowerCase()
      );

      if (validModel) {
        return validModel;
      }

      console.warn(`Unrecognized model "${recognizedModel}" returned, using default model`);
      return DEFAULT_MODEL;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Model recognition failed:', message);
      // Fallback to default model instead of throwing
      console.warn('Falling back to default model due to recognition error');
      return DEFAULT_MODEL;
    }
  }
}

