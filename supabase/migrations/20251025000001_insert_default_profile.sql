-- Insert default test user and profile for testing (with DEFAULT_USER_ID)
-- This profile will be used for testing the /api/profile endpoint
-- Note: We temporarily disable FK constraint to allow test user creation

-- Temporarily disable FK constraint
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_user_id_fkey;

-- Insert default profile for test user (without FK constraint)
INSERT INTO public.profiles (user_id, llm_model, llm_temperature)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'claude-4-sonnet',
  1.0
)
ON CONFLICT (user_id) DO NOTHING;

-- Re-enable FK constraint (but don't validate existing rows)
ALTER TABLE public.profiles 
  ADD CONSTRAINT profiles_user_id_fkey 
  FOREIGN KEY (user_id) 
  REFERENCES auth.users(id) 
  ON DELETE CASCADE
  NOT VALID;

-- Comment explaining that test user doesn't exist in auth.users
COMMENT ON TABLE public.profiles IS 'User-specific application settings. Note: Test user 00000000-0000-0000-0000-000000000000 exists without auth.users entry for testing purposes.';

