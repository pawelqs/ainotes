import type { SupabaseClient } from '../../db/supabase.client';
import type { ProfileEntity, ProfileDTO, UpdateProfileCommand } from '../../types';

/**
 * Retrieves a user's profile from the database
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID to fetch profile for
 * @returns ProfileEntity if found, null otherwise
 * @throws Error if database query fails
 */
export async function getProfileByUserId(
  supabase: SupabaseClient,
  userId: string
): Promise<ProfileEntity | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error) {
    // If profile not found, return null
    if (error.code === 'PGRST116') {
      return null;
    }
    throw error;
  }

  return data;
}

/**
 * Updates a user's profile in the database
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID whose profile to update
 * @param data - Partial profile data to update
 * @returns Updated ProfileEntity
 * @throws Error if database update fails
 */
export async function updateProfile(
  supabase: SupabaseClient,
  userId: string,
  data: UpdateProfileCommand
): Promise<ProfileEntity> {
  // First, check if profile exists
  const existingProfile = await getProfileByUserId(supabase, userId);
  
  if (!existingProfile) {
    // Profile doesn't exist, create it with all required fields
    const newProfile = {
      user_id: userId,
      llm_model: data.llm_name || 'claude-3-sonnet-20240229',
      llm_temperature: data.llm_temperature ?? 1.0,
    };
    
    const { data: createdProfile, error: insertError } = await supabase
      .from('profiles')
      .insert(newProfile)
      .select()
      .single();
    
    if (insertError) {
      throw insertError;
    }
    
    return createdProfile;
  }
  
  // Profile exists, update it
  const updateData: Record<string, unknown> = {};
  
  if (data.llm_name !== undefined) {
    updateData.llm_model = data.llm_name;
  }
  
  if (data.llm_temperature !== undefined) {
    updateData.llm_temperature = data.llm_temperature;
  }

  const { data: updatedProfile, error } = await supabase
    .from('profiles')
    .update(updateData)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return updatedProfile;
}

/**
 * Maps ProfileEntity to ProfileDTO
 * Transforms database field names to API field names
 * 
 * @param entity - Profile entity from database
 * @returns ProfileDTO for API response
 */
export function mapProfileToDTO(entity: ProfileEntity): ProfileDTO {
  return {
    user_id: entity.user_id,
    llm_name: entity.llm_model,
    llm_temperature: entity.llm_temperature,
    updated_at: entity.updated_at,
  };
}

