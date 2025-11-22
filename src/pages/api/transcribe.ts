import type { APIRoute } from 'astro';
import type { ApiErrorResponse, ApiSuccessResponse } from '../../types';
import OpenAI from 'openai';

export const prerender = false;

/**
 * POST /api/transcribe
 * Secure proxy for audio transcription using OpenAI Whisper API
 * 
 * This endpoint acts as a secure proxy for speech-to-text transcription.
 * It adds the API key server-side to prevent exposing it to the client.
 * 
 * Uses OpenAI's Whisper API (gpt-4o-transcribe or gpt-4o-mini-transcribe) for high-quality
 * transcription of audio files.
 * 
 * Request: multipart/form-data with 'audio' file field
 * 
 * Response: { success: true, data: { text: string } }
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

    // Parse multipart form data
    const formData = await request.formData();
    const audioFile = formData.get('audio');

    // Validate audio file
    if (!audioFile || !(audioFile instanceof Blob)) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Audio file is required',
          code: 'VALIDATION_ERROR',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Get OpenAI API key from environment
    const apiKey = import.meta.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error('OPENAI_API_KEY environment variable is not set');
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

    // Initialize OpenAI client
    const openai = new OpenAI({
      apiKey: apiKey,
    });

    // Convert Blob to File for OpenAI API
    // OpenAI SDK expects a File object with name property
    const file = new File([audioFile], 'audio.webm', {
      type: audioFile.type || 'audio/webm',
    });

    console.log('Starting transcription');

    // Transcribe audio using OpenAI Whisper API
    // Using gpt-4o-mini-transcribe for balance between quality and cost
    // Can also use 'gpt-4o-transcribe' for highest quality or 'whisper-1' for compatibility
    const transcription = await openai.audio.transcriptions.create({
      file: file,
      model: 'gpt-4o-mini-transcribe',
      response_format: 'text',
      // Optional: Add prompt for better context
      prompt: 'This audio may contain Polish or English speech.',
    });

    // When response_format is 'text', OpenAI returns the text as a string
    const text = (transcription as string).trim();

    console.log('TRANSCRIPTION COMPLETE:', {text});

    // Return transcribed text
    const successResponse: ApiSuccessResponse<{ text: string }> = {
      success: true,
      data: { text },
    };

    return new Response(JSON.stringify(successResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in transcription proxy:', error);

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

