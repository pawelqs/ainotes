import type { APIRoute } from 'astro';
import type { ApiErrorResponse, Message, Tool } from '../../types';
import { OpenRouterService } from '../../lib/services/llm/openrouter.service';

export const prerender = false;

/**
 * POST /api/llm
 * Secure proxy for LLM communication with tool support
 * 
 * This endpoint acts as a secure proxy between the client and OpenRouter API.
 * It adds the API key server-side to prevent exposing it to the client.
 * 
 * Request body:
 * {
 *   "messages": Message[],
 *   "tools": Tool[],
 *   "model": string,
 *   "temperature": number
 * }
 * 
 * Response: LLMResponse with content and/or tool_calls
 */
export const POST: APIRoute = async ({ locals, request }) => {
  try {
    // Check if user is authenticated
    if (!locals.user) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Unauthorized',
          code: 'UNAUTHORIZED',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Parse request body
    let body: {
      messages?: Message[];
      tools?: Tool[];
      model?: string;
      temperature?: number;
    };
    
    try {
      body = await request.json();
    } catch {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Invalid JSON in request body',
          code: 'INVALID_JSON',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Validate messages
    if (!body.messages || !Array.isArray(body.messages) || body.messages.length === 0) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Messages array is required and must not be empty',
          code: 'VALIDATION_ERROR',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Validate tools
    if (!body.tools || !Array.isArray(body.tools) || body.tools.length === 0) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Tools array is required and must not be empty',
          code: 'VALIDATION_ERROR',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Get OpenRouter API key from environment
    const apiKey = import.meta.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      console.error('OPENROUTER_API_KEY environment variable is not set');
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'AI service is not configured',
          code: 'CONFIGURATION_ERROR',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Initialize LLM service
    const llmService = new OpenRouterService(apiKey);

    console.log('[LLM API] Sending request to model:', body.model);
    console.log('[LLM API] Messages count:', body.messages.length);
    console.log('[LLM API] Last message:', body.messages[body.messages.length - 1]);

    // Call LLM with tools
    const response = await llmService.sendMessagesWithTools(
      body.messages,
      body.tools,
      body.model,
      body.temperature
    );

    console.log('[LLM API] Response finish_reason:', response.finish_reason);
    if (response.tool_calls && response.tool_calls.length > 0) {
      console.log('[LLM API] Tool calls requested:', response.tool_calls.map(tc => tc.function.name));
      console.log('[LLM API] Tool calls with parameters:', response.tool_calls.map(tc => ({
        name: tc.function.name,
        parameters: tc.function.arguments
      })));
    }
    if (response.content) {
      console.log('[LLM API] Response content:', response.content);
    }

    // Return response
    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in LLM proxy:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: {
        message: errorMessage,
        code: 'INTERNAL_ERROR',
      },
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

