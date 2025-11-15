import { useState, useEffect, useCallback } from 'react';
import type {
  ProfileDTO,
  UpdateProfileCommand,
  ApiSuccessResponse,
  ApiErrorResponse,
} from '@/types';

/**
 * Custom hook for managing user profile and AI settings
 * Handles integration with /profile API endpoint
 */
export function useProfile() {
  const [profile, setProfile] = useState<ProfileDTO | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ApiErrorResponse | null>(null);

  /**
   * Fetch user profile from API
   */
  const fetchProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/profile');
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to fetch profile');
      }

      const result = data as ApiSuccessResponse<ProfileDTO>;
      setProfile(result.data);
    } catch (err) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: err instanceof Error ? err.message : 'Unknown error occurred',
        },
      };
      setError(errorResponse);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Update user profile
   */
  const updateProfile = useCallback(async (data: UpdateProfileCommand) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const responseData = await response.json();

      if (!response.ok || !responseData.success) {
        throw new Error(responseData.error?.message || 'Failed to update profile');
      }

      const result = responseData as ApiSuccessResponse<ProfileDTO>;
      setProfile(result.data);
    } catch (err) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: err instanceof Error ? err.message : 'Unknown error occurred',
        },
      };
      setError(errorResponse);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load profile on mount
  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return {
    profile,
    isLoading,
    error,
    fetchProfile,
    updateProfile,
  };
}

