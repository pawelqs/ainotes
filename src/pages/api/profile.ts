import type { APIRoute } from 'astro';
import type { ApiSuccessResponse, ApiErrorResponse, ProfileDTO } from '../../types';
import { updateProfileSchema } from '../../lib/schemas/profile.schema';
import {
  getProfileByUserId,
  updateProfile,
  mapProfileToDTO,
} from '../../lib/services/profile.service';

export const prerender = false;

/**
 * GET /api/profile
 * Retrieves the authenticated user's profile configuration
 */
export const GET: APIRoute = async ({ locals }) => {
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

    const userId = locals.user.id;

    // Fetch profile from database
    const profile = await getProfileByUserId(locals.supabase, userId);

    // Handle profile not found
    if (!profile) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Profile not found',
          code: 'NOT_FOUND',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Map entity to DTO and return success response
    const profileDTO = mapProfileToDTO(profile);
    const successResponse: ApiSuccessResponse<ProfileDTO> = {
      success: true,
      data: profileDTO,
    };

    return new Response(JSON.stringify(successResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

/**
 * PATCH /api/profile
 * Updates the authenticated user's profile configuration
 */
export const PATCH: APIRoute = async ({ locals, request }) => {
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

    const userId = locals.user.id;

    // Parse and validate request body
    let body;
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

    // Validate with Zod schema
    const validation = updateProfileSchema.safeParse(body);
    if (!validation.success) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: validation.error.errors[0].message,
          code: 'VALIDATION_ERROR',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Update profile in database
    const updatedProfile = await updateProfile(
      locals.supabase,
      userId,
      validation.data
    );

    // Map entity to DTO and return success response
    const profileDTO = mapProfileToDTO(updatedProfile);
    const successResponse: ApiSuccessResponse<ProfileDTO> = {
      success: true,
      data: profileDTO,
    };

    return new Response(JSON.stringify(successResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

