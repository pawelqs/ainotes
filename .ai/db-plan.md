# Database Schema for ainotes


## 1. Tables

### users

This table is managed by Supabase Auth and contains core user data.

- id: UUID, PRIMARY KEY
- email: VARCHAR(255) NOT NULL UNIQUE
- encrypted_password: VARCHAR NOT NULL
- created_at: TIMESTAMPTZ NOT NULL DEFAULT now()
- confirmed_at: TIMESTAMPTZ

### profiles

This table stores user-specific application settings and has a one-to-one relationship with the users table from Supabase.

- user_id: UUID, PRIMARY KEY, REFERENCES users(id) ON DELETE CASCADE
- llm_model: VARCHAR(255) NOT NULL DEFAULT 'claude-3-sonnet-20240229'
- llm_temperature: NUMERIC(2, 1) NOT NULL DEFAULT 1.0 CHECK (llm_temperature >= 0.0 AND llm_temperature <= 2.0)
- created_at: TIMESTAMPTZ NOT NULL DEFAULT now()
- updated_at: TIMESTAMPTZ NOT NULL DEFAULT now()

### notes

This table stores the notes created by users.

- id: UUID PRIMARY KEY DEFAULT gen_random_uuid()
- user_id: UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE
- title: TEXT NOT NULL DEFAULT ''
- content: TEXT NOT NULL DEFAULT ''
- previous_content: TEXT NULLABLE
- created_at: TIMESTAMPTZ NOT NULL DEFAULT now()
- updated_at: TIMESTAMPTZ NOT NULL DEFAULT now()


## 2. Relationships

- each user (users) has one profile (profiles)
- one user (users) has many notes (notes)
- deleting a profile will cascade and delete all associated notes.


## 3. Indexes

To optimize query performance, the following indexes will be created:

- index on column `user_id` in table notes
- index on column `title` in table notes


## 4. Triggers

- automatically create new profile for a user upon registration.
- automatically update the `updated_at` column whenever a row is modified in the `profiles` or `notes` tables.
- automatically remove notes on user delete


## 5. Row-Level Security (RLS)

RLS is enabled to ensure that users can only access their own data.


## 6. Additional Notes

- User Management: User authentication and the `auth.users` table are managed by Supabase Auth.
- Data Integrity: The `ON DELETE CASCADE` constraint on foreign keys ensures that when a user is deleted, all their associated data (`profiles` and `notes`) is also cleanly removed from the database.
- Soft Deletes: The implementation of soft deletes was considered but deferred for post-MVP development to align with the project requirements, which specify permanent deletion for now.
- Conversation Context: As per the planning session, the AI conversation context will be managed on the client-side and is not persisted in the database in the MVP.
