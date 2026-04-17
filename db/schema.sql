CREATE TABLE IF NOT EXISTS app_4040_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  language_preference TEXT NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_4040_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_4040_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  total_tasks_created INTEGER NOT NULL DEFAULT 0,
  total_tasks_completed INTEGER NOT NULL DEFAULT 0,
  unique_days_active INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, week_start)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_app_4040_tasks_user_id ON app_4040_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_app_4040_tasks_is_completed ON app_4040_tasks(is_completed);
CREATE INDEX IF NOT EXISTS idx_app_4040_analytics_user_id_week ON app_4040_analytics(user_id, week_start);

-- Enable RLS
ALTER TABLE app_4040_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_4040_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_4040_analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
DROP POLICY IF EXISTS "User can view own profile" ON app_4040_profiles;
CREATE POLICY "User can view own profile" ON app_4040_profiles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can update own profile" ON app_4040_profiles;
CREATE POLICY "User can update own profile" ON app_4040_profiles
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can insert own profile" ON app_4040_profiles;
CREATE POLICY "User can insert own profile" ON app_4040_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can delete own profile" ON app_4040_profiles;
CREATE POLICY "User can delete own profile" ON app_4040_profiles
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for tasks
DROP POLICY IF EXISTS "User can view own tasks" ON app_4040_tasks;
CREATE POLICY "User can view own tasks" ON app_4040_tasks
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can create own tasks" ON app_4040_tasks;
CREATE POLICY "User can create own tasks" ON app_4040_tasks
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can update own tasks" ON app_4040_tasks;
CREATE POLICY "User can update own tasks" ON app_4040_tasks
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can delete own tasks" ON app_4040_tasks;
CREATE POLICY "User can delete own tasks" ON app_4040_tasks
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for analytics
DROP POLICY IF EXISTS "User can view own analytics" ON app_4040_analytics;
CREATE POLICY "User can view own analytics" ON app_4040_analytics
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can insert own analytics" ON app_4040_analytics;
CREATE POLICY "User can insert own analytics" ON app_4040_analytics
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "User can update own analytics" ON app_4040_analytics;
CREATE POLICY "User can update own analytics" ON app_4040_analytics
  FOR UPDATE USING (auth.uid() = user_id);

-- Realtime: Enable live updates for tasks and profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'app_4040_tasks'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_4040_tasks;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'app_4040_profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_4040_profiles;
  END IF;
END $$;