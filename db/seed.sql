INSERT INTO auth.users (id, email, email_confirmed_at, role)
VALUES (
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  'user@example.com',
  NOW(),
  'authenticated'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO app_4040_profiles (user_id, language_preference)
VALUES ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'en')
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO app_4040_tasks (user_id, title, is_completed)
VALUES
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Learn Supabase', FALSE),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Build a to-do app', TRUE)
ON CONFLICT DO NOTHING;