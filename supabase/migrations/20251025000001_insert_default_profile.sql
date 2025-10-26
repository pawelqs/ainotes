-- Insert default test user and profile for testing (with DEFAULT_USER_ID)
-- This profile will be used for testing the /api/profile and /api/notes endpoints
-- Note: Creates a test user in auth.users for development purposes

-- Insert test user into auth.users
-- This is needed for foreign key constraints in profiles and notes tables
INSERT INTO auth.users (
  id,
  instance_id,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  role
)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-0000-0000-000000000000',
  'test@example.com',
  '$2a$10$FAKEHASHFAKEHASHFAKEHASHFAKEHASHFAKEHASHFAKEHASHFAKE', -- fake bcrypt hash
  now(),
  now(),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{}',
  false,
  'authenticated'
)
ON CONFLICT (id) DO NOTHING;

-- Insert default profile for test user
INSERT INTO public.profiles (user_id, llm_model, llm_temperature)
VALUES (
  '00000000-0000-0000-0000-000000000000',
  'claude-4-sonnet',
  1.0
)
ON CONFLICT (user_id) DO NOTHING;

-- Comment explaining test setup
COMMENT ON TABLE public.profiles IS 'User-specific application settings. Test user 00000000-0000-0000-0000-000000000000 exists for development/testing purposes.';

