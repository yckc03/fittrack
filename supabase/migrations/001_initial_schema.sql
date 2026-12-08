-- ============================================
-- MIGRATION 001: INITIAL SCHEMA
-- Core tables: profiles, exercises, workouts, sets, programs
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- ENUMS
-- ============================================

CREATE TYPE exercise_category AS ENUM (
  'compound', 'isolation', 'machine', 'cardio', 'core', 'mobility'
);

CREATE TYPE equipment_type AS ENUM (
  'barbell', 'dumbbell', 'kettlebell', 'cable', 'machine',
  'bodyweight', 'bands', 'smith_machine', 'plate_loaded', 'other'
);

CREATE TYPE workout_status AS ENUM (
  'planned', 'in_progress', 'completed', 'cancelled'
);

CREATE TYPE set_type AS ENUM (
  'normal', 'warmup', 'drop', 'failure', 'amrap'
);

CREATE TYPE pr_type AS ENUM (
  'weight', 'reps', 'volume', '1rm'
);

CREATE TYPE program_schedule_type AS ENUM (
  'fixed_days', 'interval', 'flexible'
);

CREATE TYPE goal_type AS ENUM (
  'body_weight', 'body_fat', 'strength', 'volume',
  'frequency', 'streak', 'measurement', 'custom'
);

CREATE TYPE streak_type AS ENUM (
  'workout_days', 'workout_weeks', 'no_missed_days'
);

CREATE TYPE badge_category AS ENUM (
  'strength', 'consistency', 'volume', 'body', 'social', 'special'
);

CREATE TYPE badge_rarity AS ENUM (
  'common', 'uncommon', 'rare', 'epic', 'legendary'
);

CREATE TYPE friend_status AS ENUM (
  'pending', 'accepted', 'blocked'
);

CREATE TYPE activity_type AS ENUM (
  'workout_completed', 'pr_achieved', 'badge_earned',
  'goal_achieved', 'program_started', 'weight_logged'
);

CREATE TYPE template_category AS ENUM (
  'strength', 'hypertrophy', 'powerlifting', 'bodybuilding', 'crossfit', 'general'
);

CREATE TYPE difficulty_level AS ENUM (
  'beginner', 'intermediate', 'advanced'
);

CREATE TYPE progression_type AS ENUM (
  'linear', 'double', 'wave', 'rpe_based', 'none'
);

CREATE TYPE force_type AS ENUM (
  'push', 'pull', 'static', 'cardio'
);

CREATE TYPE muscle_group AS ENUM (
  'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms',
  'abs', 'obliques', 'lower_back', 'glutes', 'quadriceps', 'hamstrings',
  'calves', 'adductors', 'abductors', 'traps', 'rear_delts', 'lats',
  'cardio', 'full_body'
);

CREATE TYPE language_code AS ENUM ('tr', 'en', 'nl');
CREATE TYPE theme_mode AS ENUM ('light', 'dark', 'system');
CREATE TYPE unit_system AS ENUM ('metric', 'imperial');
CREATE TYPE date_format_type AS ENUM ('DD.MM.YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD');
CREATE TYPE time_format_type AS ENUM ('24h', '12h');
CREATE TYPE gender_type AS ENUM ('male', 'female', 'other');
CREATE TYPE experience_level AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE goal_type_extended AS ENUM ('strength', 'hypertrophy', 'endurance', 'weight_loss', 'general');

-- ============================================
-- PROFILES TABLE
-- ============================================

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  date_of_birth DATE,
  height_cm DECIMAL(5,2),
  gender gender_type,
  experience_level experience_level,
  goal goal_type_extended,
  preferred_unit unit_system DEFAULT 'metric',
  language language_code DEFAULT 'tr',
  theme theme_mode DEFAULT 'system',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- USER SETTINGS
-- ============================================

CREATE TABLE user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  notifications_push BOOLEAN DEFAULT TRUE,
  notifications_email BOOLEAN DEFAULT FALSE,
  rest_timer_sound BOOLEAN DEFAULT TRUE,
  haptic_feedback BOOLEAN DEFAULT TRUE,
  auto_rest_timer BOOLEAN DEFAULT TRUE,
  default_rest_seconds INTEGER DEFAULT 90,
  plate_calculator_enabled BOOLEAN DEFAULT TRUE,
  bar_weight_kg DECIMAL(5,2) DEFAULT 20.0,
  available_plates_kg DECIMAL(5,2)[] DEFAULT ARRAY[1.25, 2.5, 5, 10, 15, 20, 25],
  language language_code DEFAULT 'tr',
  theme theme_mode DEFAULT 'system',
  date_format date_format_type DEFAULT 'DD.MM.YYYY',
  time_format time_format_type DEFAULT '24h',
  share_workouts_by_default BOOLEAN DEFAULT FALSE,
  share_body_stats_by_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

-- ============================================
-- EXERCISES TABLE
-- ============================================

CREATE TABLE exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_en TEXT,
  name_nl TEXT,
  category exercise_category NOT NULL,
  primary_muscle_group muscle_group NOT NULL,
  secondary_muscle_groups muscle_group[],
  equipment equipment_type NOT NULL,
  movement_pattern TEXT,
  force_type force_type,
  difficulty difficulty_level,
  instructions TEXT,
  instructions_en TEXT,
  instructions_nl TEXT,
  video_url TEXT,
  image_url TEXT,
  is_custom BOOLEAN DEFAULT FALSE,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for exercises
CREATE INDEX idx_exercises_category ON exercises(category);
CREATE INDEX idx_exercises_muscle_group ON exercises(primary_muscle_group);
CREATE INDEX idx_exercises_equipment ON exercises(equipment);
CREATE INDEX idx_exercises_is_custom ON exercises(is_custom);
CREATE INDEX idx_exercises_created_by ON exercises(created_by);
CREATE INDEX idx_exercises_name_search ON exercises USING GIN (to_tsvector('turkish', name));

-- ============================================
-- WORKOUTS TABLE
-- ============================================

CREATE TABLE workouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  program_id UUID REFERENCES programs(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  status workout_status DEFAULT 'planned',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  total_volume_kg DECIMAL(10,2),
  total_sets INTEGER,
  total_reps INTEGER,
  notes TEXT,
  rpe_average DECIMAL(3,1),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_workouts_user_id ON workouts(user_id);
CREATE INDEX idx_workouts_status ON workouts(status);
CREATE INDEX idx_workouts_created_at ON workouts(created_at DESC);
CREATE INDEX idx_workouts_program_id ON workouts(program_id);

-- ============================================
-- WORKOUT EXERCISES TABLE
-- ============================================

CREATE TABLE workout_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id UUID NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
  order_index INTEGER NOT NULL,
  superset_id UUID,
  superset_order INTEGER,
  target_sets INTEGER NOT NULL DEFAULT 3,
  target_reps INTEGER,
  target_weight_kg DECIMAL(7,2),
  target_rpe DECIMAL(3,1),
  rest_seconds INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_workout_exercises_workout_id ON workout_exercises(workout_id);
CREATE INDEX idx_workout_exercises_exercise_id ON workout_exercises(exercise_id);
CREATE INDEX idx_workout_exercises_superset_id ON workout_exercises(superset_id);

-- ============================================
-- WORKOUT SETS TABLE
-- ============================================

CREATE TABLE workout_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_exercise_id UUID NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
  set_number INTEGER NOT NULL,
  type set_type DEFAULT 'normal',
  weight_kg DECIMAL(7,2),
  reps INTEGER,
  duration_seconds INTEGER,
  distance_meters DECIMAL(7,2),
  rpe DECIMAL(3,1),
  rir DECIMAL(3,1),
  completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  rest_seconds INTEGER,
  is_personal_record BOOLEAN DEFAULT FALSE,
  pr_type pr_type,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_workout_sets_workout_exercise_id ON workout_sets(workout_exercise_id);
CREATE INDEX idx_workout_sets_completed ON workout_sets(completed);

-- ============================================
-- PROGRAMS TABLE
-- ============================================

CREATE TABLE programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  schedule_type program_schedule_type DEFAULT 'fixed_days',
  schedule_data JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  is_template BOOLEAN DEFAULT FALSE,
  template_category template_category,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_programs_user_id ON programs(user_id);
CREATE INDEX idx_programs_is_template ON programs(is_template);
CREATE INDEX idx_programs_is_active ON programs(is_active);

-- ============================================
-- PROGRAM DAYS TABLE
-- ============================================

CREATE TABLE program_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  day_order INTEGER NOT NULL,
  day_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_program_days_program_id ON program_days(program_id);

-- ============================================
-- PROGRAM EXERCISES TABLE
-- ============================================

CREATE TABLE program_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_day_id UUID NOT NULL REFERENCES program_days(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
  order_index INTEGER NOT NULL,
  superset_id UUID,
  superset_order INTEGER,
  target_sets INTEGER NOT NULL DEFAULT 3,
  target_reps_min INTEGER,
  target_reps_max INTEGER,
  target_weight_kg DECIMAL(7,2),
  target_rpe DECIMAL(3,1),
  rest_seconds INTEGER,
  progression_type progression_type DEFAULT 'none',
  progression_data JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_program_exercises_program_day_id ON program_exercises(program_day_id);
CREATE INDEX idx_program_exercises_exercise_id ON program_exercises(exercise_id);

-- ============================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_exercises_updated_at BEFORE UPDATE ON exercises FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_workouts_updated_at BEFORE UPDATE ON workouts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_workout_exercises_updated_at BEFORE UPDATE ON workout_exercises FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_workout_sets_updated_at BEFORE UPDATE ON workout_sets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_programs_updated_at BEFORE UPDATE ON programs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_program_days_updated_at BEFORE UPDATE ON program_days FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_program_exercises_updated_at BEFORE UPDATE ON program_exercises FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();