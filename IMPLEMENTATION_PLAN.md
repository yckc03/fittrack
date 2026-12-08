# Workout Tracker - Professional Fitness Platform
## Complete Implementation Plan

---

## Executive Summary

Transform the current vanilla JS PWA (localStorage only) into a **professional-grade fitness platform** with:
- **React 18 + TypeScript + Vite** frontend
- **Supabase** (PostgreSQL + Auth + Realtime + Storage) backend
- **Multi-language** (TR, EN, NL) with i18next
- **Design System** with dark/light themes, animations, bottom navigation
- **200+ Exercise Library** with categories, search, custom exercises
- **Advanced Workout Tracking** (sets/reps/weight, rest timer, RPE/RIR, supersets, templates)
- **Strength Analytics** (1RM Epley/Brzycki, PRs, progressive overload detection)
- **Charts & Statistics** (Recharts: daily/weekly/monthly/yearly, per-exercise, volume, frequency)
- **Muscle Group Analysis** (interactive SVG body map, heatmap, balance indicators)
- **Body Tracking** (weight, measurements, progress photos, goals)
- **Goals & Motivation** (targets, streaks, badges, weekly/monthly reports)
- **Social Features** (profiles, friends, workout sharing, leaderboards)
- **Technical**: RLS, PWA (Workbox), offline-first (IndexedDB + sync), GDPR, HTTPS deploy (Vercel)

---

## Phase 1: Infrastructure & Foundation (Weeks 1-3)

### 1.1 Project Setup & Tooling

**Files to Create:**
```
/Users/yasarcekic/AI-Projeler/ilk-test/workout-tracker/
├── package.json                    # React + TS + Vite + all deps
├── tsconfig.json                   # Strict TypeScript config
├── tsconfig.node.json              # Vite config TS
├── vite.config.ts                  # Vite config with PWA plugin
├── .env.example                    # Env template
├── .env.local                      # Local env (gitignored)
├── .eslintrc.cjs                   # ESLint with React/TS rules
├── .prettierrc                     # Prettier config
├── .gitignore
├── index.html                      # Updated for React
├── public/
│   ├── manifest.json               # Updated PWA manifest
│   ├── robots.txt
│   └── icons/                      # PWA icons (reuse existing)
├── src/
│   ├── main.tsx                    # Entry point
│   ├── App.tsx                     # Root component
│   ├── vite-env.d.ts               # Vite types
│   ├── styles/
│   │   ├── globals.css             # CSS variables, reset, base
│   │   ├── variables.css           # Design tokens (colors, spacing, etc.)
│   │   ├── themes.css              # Dark/light theme variables
│   │   └── animations.css          # Keyframes, transitions
│   ├── lib/
│   │   ├── supabase.ts             # Supabase client (browser)
│   │   ├── supabase-server.ts      # Supabase client (SSR if needed)
│   │   ├── i18n.ts                 # i18next configuration
│   │   ├── date.ts                 # Date-fns utilities
│   │   ├── calculations.ts         # 1RM, volume, PR calculations
│   │   ├── storage.ts              # IndexedDB wrapper (idb)
│   │   ├── sync.ts                 # Offline sync queue
│   │   └── analytics.ts            # Event tracking
│   ├── hooks/
│   │   ├── useAuth.ts              # Auth state & methods
│   │   ├── useTheme.ts             # Theme management
│   │   ├── useLocale.ts            # Locale management
│   │   ├── useOnline.ts            # Online/offline detection
│   │   ├── useSupabaseQuery.ts     # TanStack Query wrappers
│   │   └── useMediaQuery.ts        # Responsive breakpoints
│   ├── context/
│   │   ├── AuthProvider.tsx
│   │   ├── ThemeProvider.tsx
│   │   ├── LocaleProvider.tsx
│   │   └── WorkoutProvider.tsx     # Active workout state
│   ├── types/
│   │   ├── database.ts             # Supabase generated types
│   │   ├── exercise.ts
│   │   ├── workout.ts
│   │   ├── program.ts
│   │   ├── body.ts
│   │   ├── social.ts
│   │   └── common.ts
│   ├── components/
│   │   ├── ui/                     # Design system components
│   │   ├── layout/                 # Layout components
│   │   ├── workout/                # Workout-specific
│   │   ├── exercise/               # Exercise library
│   │   ├── analytics/              # Charts & stats
│   │   ├── body/                   # Body tracking
│   │   ├── social/                 # Social features
│   │   └── settings/               # Settings UI
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Workout.tsx
│   │   ├── ExerciseLibrary.tsx
│   │   ├── Programs.tsx
│   │   ├── History.tsx
│   │   ├── Analytics.tsx
│   │   ├── Body.tsx
│   │   ├── Goals.tsx
│   │   ├── Social.tsx
│   │   ├── Profile.tsx
│   │   ├── Settings.tsx
│   │   ├── Auth/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── ForgotPassword.tsx
│   │   │   └── ResetPassword.tsx
│   │   └── Onboarding.tsx
│   ├── services/
│   │   ├── auth.ts                 # Auth API
│   │   ├── exercises.ts            # Exercise CRUD
│   │   ├── workouts.ts             # Workout CRUD
│   │   ├── programs.ts             # Program CRUD
│   │   ├── body.ts                 # Body tracking API
│   │   ├── social.ts               # Social API
│   │   ├── analytics.ts            # Analytics queries
│   │   └── storage.ts              # File upload (photos)
│   ├── utils/
│   │   ├── format.ts               # Formatting utilities
│   │   ├── validation.ts           # Zod schemas
│   │   ├── constants.ts            # App constants
│   │   └── helpers.ts              # Misc helpers
│   └── locales/
│       ├── tr.json                 # Turkish translations
│       ├── en.json                 # English translations
│       └── nl.json                 # Dutch translations
```

**Dependencies to Install:**
```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "@supabase/supabase-js": "^2.39.0",
    "@supabase/auth-ui-react": "^0.4.7",
    "@supabase/auth-ui-shared": "^0.1.8",
    "@tanstack/react-query": "^5.13.0",
    "@tanstack/react-query-devtools": "^5.13.0",
    "i18next": "^23.7.0",
    "react-i18next": "^14.0.0",
    "i18next-browser-languagedetector": "^7.2.0",
    "i18next-http-backend": "^2.4.0",
    "zustand": "^4.4.7",
    "recharts": "^2.10.3",
    "date-fns": "^3.0.6",
    "date-fns-tz": "^2.0.0",
    "zod": "^3.22.4",
    "react-hook-form": "^7.49.0",
    "@hookform/resolvers": "^3.3.2",
    "lucide-react": "^0.299.0",
    "framer-motion": "^10.17.0",
    "clsx": "^2.0.0",
    "tailwind-merge": "^2.2.0",
    "idb": "^8.0.0",
    "workbox-window": "^7.0.0",
    "sonner": "^1.2.4"
  },
  "devDependencies": {
    "@types/react": "^18.2.45",
    "@types/react-dom": "^18.2.18",
    "@typescript-eslint/eslint-plugin": "^6.15.0",
    "@typescript-eslint/parser": "^6.15.0",
    "@vitejs/plugin-react": "^4.2.1",
    "typescript": "^5.3.3",
    "vite": "^5.0.8",
    "vite-plugin-pwa": "^0.17.4",
    "eslint": "^8.56.0",
    "eslint-plugin-react-hooks": "^4.6.0",
    "eslint-plugin-react-refresh": "^0.4.5",
    "prettier": "^3.1.1",
    "supabase": "^1.140.0"
  }
}
```

### 1.2 Supabase Project Setup

**Database Schema (Run via Supabase CLI or Dashboard):**

```sql
-- ============================================
-- CORE TABLES
-- ============================================

-- Users profile (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  locale TEXT DEFAULT 'tr' CHECK (locale IN ('tr', 'en', 'nl')),
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  timezone TEXT DEFAULT 'Europe/Istanbul',
  units TEXT DEFAULT 'metric' CHECK (units IN ('metric', 'imperial')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  is_public BOOLEAN DEFAULT true,
  show_stats BOOLEAN DEFAULT true
);

-- Exercise library (200+ exercises)
CREATE TABLE exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_en TEXT,
  name_nl TEXT,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'compound_push', 'compound_pull', 'compound_legs',
    'machine_push', 'machine_pull', 'machine_legs',
    'isolation_push', 'isolation_pull', 'isolation_legs',
    'core', 'cardio', 'mobility', 'custom'
  )),
  primary_muscle TEXT NOT NULL,
  secondary_muscles TEXT[],
  equipment TEXT NOT NULL CHECK (equipment IN (
    'barbell', 'dumbbell', 'machine', 'cable', 'bodyweight',
    'kettlebell', 'band', 'smith', 'plate', 'other'
  )),
  type TEXT NOT NULL CHECK (type IN ('weight', 'bodyweight', 'time', 'distance', 'reps')),
  force_type TEXT CHECK (force_type IN ('push', 'pull', 'static', 'cardio')),
  mechanics TEXT CHECK (mechanics IN ('compound', 'isolation', 'machine')),
  difficulty TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  instructions TEXT,
  instructions_en TEXT,
  instructions_nl TEXT,
  video_url TEXT,
  image_url TEXT,
  is_custom BOOLEAN DEFAULT FALSE,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workout sessions
CREATE TABLE workouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  program_id UUID REFERENCES programs(id) ON DELETE SET NULL,
  name TEXT,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  total_volume_kg DECIMAL(10,2),
  total_sets INTEGER,
  total_reps INTEGER,
  notes TEXT,
  rpe_avg DECIMAL(3,1),
  is_completed BOOLEAN DEFAULT FALSE,
  is_template BOOLEAN DEFAULT FALSE,
  template_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workout exercises (junction with set details)
CREATE TABLE workout_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id UUID NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
  exercise_order INTEGER NOT NULL,
  superset_group INTEGER DEFAULT 0,
  superset_order INTEGER DEFAULT 0,
  rest_seconds INTEGER,
  target_sets INTEGER,
  target_reps INTEGER,
  target_weight_kg DECIMAL(6,2),
  target_rpe DECIMAL(3,1),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Individual sets
CREATE TABLE sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_exercise_id UUID NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
  set_number INTEGER NOT NULL,
  weight_kg DECIMAL(6,2),
  reps INTEGER,
  duration_seconds INTEGER,
  distance_meters DECIMAL(6,2),
  rpe DECIMAL(3,1),
  rir DECIMAL(3,1),
  is_completed BOOLEAN DEFAULT FALSE,
  is_warmup BOOLEAN DEFAULT FALSE,
  is_drop_set BOOLEAN DEFAULT FALSE,
  is_failure BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  rest_before_seconds INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Programs (workout templates)
CREATE TABLE programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  description_en TEXT,
  description_nl TEXT,
  frequency_per_week INTEGER,
  estimated_duration_minutes INTEGER,
  difficulty TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  goal TEXT CHECK (goal IN ('strength', 'hypertrophy', 'endurance', 'power', 'general')),
  is_public BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Program exercises
CREATE TABLE program_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
  day_index INTEGER NOT NULL, -- 0-6 for weekly, or 0-N for linear
  exercise_order INTEGER NOT NULL,
  target_sets INTEGER NOT NULL DEFAULT 3,
  target_reps_min INTEGER,
  target_reps_max INTEGER,
  target_weight_kg DECIMAL(6,2),
  target_rpe DECIMAL(3,1),
  rest_seconds INTEGER DEFAULT 90,
  superset_group INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- BODY TRACKING
-- ============================================

CREATE TABLE body_weight_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  weight_kg DECIMAL(5,2) NOT NULL,
  body_fat_pct DECIMAL(4,1),
  muscle_mass_kg DECIMAL(5,2),
  water_pct DECIMAL(4,1),
  bone_mass_kg DECIMAL(4,1),
  visceral_fat INTEGER,
  bmi DECIMAL(4,1),
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual', 'scale', 'app')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE body_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chest_cm DECIMAL(5,1),
  waist_cm DECIMAL(5,1),
  hips_cm DECIMAL(5,1),
  neck_cm DECIMAL(4,1),
  bicep_left_cm DECIMAL(4,1),
  bicep_right_cm DECIMAL(4,1),
  forearm_left_cm DECIMAL(4,1),
  forearm_right_cm DECIMAL(4,1),
  thigh_left_cm DECIMAL(5,1),
  thigh_right_cm DECIMAL(5,1),
  calf_left_cm DECIMAL(4,1),
  calf_right_cm DECIMAL(4,1),
  shoulder_cm DECIMAL(5,1),
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE progress_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  photo_type TEXT CHECK (photo_type IN ('front', 'back', 'side_left', 'side_right', 'other')),
  weight_kg DECIMAL(5,2),
  body_fat_pct DECIMAL(4,1),
  taken_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_private BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- GOALS & MOTIVATION
-- ============================================

CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN (
    'weight_loss', 'weight_gain', 'body_fat', 'muscle_gain',
    'strength_1rm', 'workout_frequency', 'volume', 'streak',
    'measurement', 'custom'
  )),
  target_value DECIMAL(10,2),
  current_value DECIMAL(10,2),
  unit TEXT,
  exercise_id UUID REFERENCES exercises(id),
  measurement_type TEXT,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  target_date DATE,
  is_active BOOLEAN DEFAULT TRUE,
  is_achieved BOOLEAN DEFAULT FALSE,
  achieved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  name_en TEXT,
  name_nl TEXT,
  description TEXT,
  description_en TEXT,
  description_nl TEXT,
  icon TEXT,
  category TEXT CHECK (category IN ('workout', 'strength', 'consistency', 'body', 'social', 'special')),
  requirement_type TEXT,
  requirement_value JSONB,
  rarity TEXT CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary')),
  points INTEGER DEFAULT 10,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  progress JSONB,
  UNIQUE(user_id, badge_id)
);

CREATE TABLE streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('workout', 'active_days', 'logging')),
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_activity_date DATE,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, type)
);

-- ============================================
-- SOCIAL
-- ============================================

CREATE TABLE friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  addressee_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  UNIQUE(requester_id, addressee_id)
);

CREATE TABLE workout_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id UUID NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  caption TEXT,
  is_public BOOLEAN DEFAULT TRUE,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE workout_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_id UUID NOT NULL REFERENCES workout_shares(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(share_id, user_id)
);

CREATE TABLE workout_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_id UUID NOT NULL REFERENCES workout_shares(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES workout_comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE leaderboards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  period TEXT NOT NULL CHECK (period IN ('weekly', 'monthly', 'yearly', 'all_time')),
  metric TEXT NOT NULL CHECK (metric IN ('volume', 'workouts', 'duration', 'streak', 'strength')),
  exercise_id UUID REFERENCES exercises(id),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE leaderboard_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  leaderboard_id UUID NOT NULL REFERENCES leaderboards(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rank INTEGER NOT NULL,
  value DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(leaderboard_id, user_id)
);

-- ============================================
-- NOTIFICATIONS & SETTINGS
-- ============================================

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  data JSONB,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Workout defaults
  default_rest_seconds INTEGER DEFAULT 90,
  auto_start_rest_timer BOOLEAN DEFAULT TRUE,
  haptic_feedback BOOLEAN DEFAULT TRUE,
  sound_alerts BOOLEAN DEFAULT FALSE,
  voice_cues BOOLEAN DEFAULT FALSE,
  -- Display
  weight_unit TEXT DEFAULT 'kg' CHECK (weight_unit IN ('kg', 'lb')),
  distance_unit TEXT DEFAULT 'km' CHECK (distance_unit IN ('km', 'mi')),
  date_format TEXT DEFAULT 'DD/MM/YYYY',
  time_format TEXT DEFAULT '24h',
  -- Privacy
  profile_public BOOLEAN DEFAULT TRUE,
  stats_public BOOLEAN DEFAULT TRUE,
  leaderboard_opt_in BOOLEAN DEFAULT TRUE,
  -- Notifications
  push_workout_reminders BOOLEAN DEFAULT TRUE,
  push_social BOOLEAN DEFAULT TRUE,
  push_goals BOOLEAN DEFAULT TRUE,
  email_weekly_report BOOLEAN DEFAULT TRUE,
  email_achievements BOOLEAN DEFAULT TRUE,
  -- Advanced
  auto_backup BOOLEAN DEFAULT TRUE,
  debug_mode BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE body_weight_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE body_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read all public, write own
CREATE POLICY "Public profiles readable" ON profiles FOR SELECT USING (is_public = true OR auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Exercises: everyone reads, only admins/owners write custom
CREATE POLICY "Exercises readable by all" ON exercises FOR SELECT USING (true);
CREATE POLICY "Users can create custom exercises" ON exercises FOR INSERT WITH CHECK (auth.uid() = created_by AND is_custom = true);
CREATE POLICY "Users can update own custom exercises" ON exercises FOR UPDATE USING (auth.uid() = created_by AND is_custom = true);

-- Workouts: users CRUD own
CREATE POLICY "Users manage own workouts" ON workouts FOR ALL USING (auth.uid() = user_id);

-- Workout exercises: via workout ownership
CREATE POLICY "Users manage own workout exercises" ON workout_exercises FOR ALL USING (
  EXISTS (SELECT 1 FROM workouts WHERE id = workout_id AND user_id = auth.uid())
);

-- Sets: via workout ownership
CREATE POLICY "Users manage own sets" ON sets FOR ALL USING (
  EXISTS (
    SELECT 1 FROM workout_exercises we
    JOIN workouts w ON w.id = we.workout_id
    WHERE we.id = workout_exercise_id AND w.user_id = auth.uid()
  )
);

-- Programs: users CRUD own, read public
CREATE POLICY "Users manage own programs" ON programs FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Public programs readable" ON programs FOR SELECT USING (is_public = true OR auth.uid() = user_id);

-- Program exercises: via program ownership
CREATE POLICY "Users manage own program exercises" ON program_exercises FOR ALL USING (
  EXISTS (SELECT 1 FROM programs WHERE id = program_id AND user_id = auth.uid())
);

-- Body tracking: users CRUD own
CREATE POLICY "Users manage own body weight" ON body_weight_logs FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage own measurements" ON body_measurements FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage own photos" ON progress_photos FOR ALL USING (auth.uid() = user_id);

-- Goals: users CRUD own
CREATE POLICY "Users manage own goals" ON goals FOR ALL USING (auth.uid() = user_id);

-- Badges: read all, users see own earned
CREATE POLICY "Badges readable by all" ON badges FOR SELECT USING (true);
CREATE POLICY "Users see own badges" ON user_badges FOR SELECT USING (auth.uid() = user_id);

-- Streaks: users own
CREATE POLICY "Users manage own streaks" ON streaks FOR ALL USING (auth.uid() = user_id);

-- Friendships: users see own
CREATE POLICY "Users see own friendships" ON friendships FOR SELECT USING (auth.uid() = requester_id OR auth.uid() = addressee_id);
CREATE POLICY "Users can request friendship" ON friendships FOR INSERT WITH CHECK (auth.uid() = requester_id);
CREATE POLICY "Users can accept/block" ON friendships FOR UPDATE USING (auth.uid() = addressee_id);

-- Shares: public readable, owners manage
CREATE POLICY "Public shares readable" ON workout_shares FOR SELECT USING (is_public = true OR auth.uid() = user_id);
CREATE POLICY "Users manage own shares" ON workout_shares FOR ALL USING (auth.uid() = user_id);

-- Likes: public readable, users manage own
CREATE POLICY "Likes readable" ON workout_likes FOR SELECT USING (true);
CREATE POLICY "Users manage own likes" ON workout_likes FOR ALL USING (auth.uid() = user_id);

-- Comments: public readable, users manage own
CREATE POLICY "Comments readable" ON workout_comments FOR SELECT USING (true);
CREATE POLICY "Users manage own comments" ON workout_comments FOR ALL USING (auth.uid() = user_id);

-- Notifications: users own
CREATE POLICY "Users manage own notifications" ON notifications FOR ALL USING (auth.uid() = user_id);

-- Settings: users own
CREATE POLICY "Users manage own settings" ON user_settings FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX idx_workouts_user_date ON workouts(user_id, started_at DESC);
CREATE INDEX idx_workouts_program ON workouts(program_id);
CREATE INDEX idx_workout_exercises_workout ON workout_exercises(workout_id);
CREATE INDEX idx_sets_workout_exercise ON sets(workout_exercise_id);
CREATE INDEX idx_programs_user ON programs(user_id);
CREATE INDEX idx_program_exercises_program ON program_exercises(program_id);
CREATE INDEX idx_body_weight_user_date ON body_weight_logs(user_id, logged_at DESC);
CREATE INDEX idx_body_measurements_user_date ON body_measurements(user_id, logged_at DESC);
CREATE INDEX idx_progress_photos_user_date ON progress_photos(user_id, taken_at DESC);
CREATE INDEX idx_goals_user_active ON goals(user_id, is_active);
CREATE INDEX idx_friendships_requester ON friendships(requester_id);
CREATE INDEX idx_friendships_addressee ON friendships(addressee_id);
CREATE INDEX idx_workout_shares_user ON workout_shares(user_id);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read);
CREATE INDEX idx_exercises_category ON exercises(category);
CREATE INDEX idx_exercises_muscle ON exercises(primary_muscle);
CREATE INDEX idx_exercises_search ON exercises USING gin(to_tsvector('simple', name || ' ' || COALESCE(name_en, '') || ' ' || COALESCE(name_nl, '')));

-- ============================================
-- TRIGGERS & FUNCTIONS
-- ============================================

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO profiles (id, display_name, username)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'user_name')
  ON CONFLICT (id) DO NOTHING;
  
  INSERT INTO user_settings (user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  INSERT INTO streaks (user_id, type) VALUES (NEW.id, 'workout') ON CONFLICT DO NOTHING;
  INSERT INTO streaks (user_id, type) VALUES (NEW.id, 'active_days') ON CONFLICT DO NOTHING;
  INSERT INTO streaks (user_id, type) VALUES (NEW.id, 'logging') ON CONFLICT DO NOTHING;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Update updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_exercises_updated_at BEFORE UPDATE ON exercises FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_workouts_updated_at BEFORE UPDATE ON workouts FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_programs_updated_at BEFORE UPDATE ON programs FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_goals_updated_at BEFORE UPDATE ON goals FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Realtime: Enable for social features
ALTER PUBLICATION supabase_realtime ADD TABLE workout_shares;
ALTER PUBLICATION supabase_realtime ADD TABLE workout_likes;
ALTER PUBLICATION supabase_realtime ADD TABLE workout_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE friendships;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
```

### 1.3 Supabase Storage Buckets

```sql
-- Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('progress-photos', 'progress-photos', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('exercise-images', 'exercise-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('exercise-videos', 'exercise-videos', true, 52428800, ARRAY['video/mp4', 'video/webm']);

-- Storage policies
CREATE POLICY "Avatar upload" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]
);
CREATE POLICY "Avatar public read" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Avatar update own" ON storage.objects FOR UPDATE USING (
  bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Progress photos upload" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'progress-photos' AND auth.uid()::text = (storage.foldername(name))[1]
);
CREATE POLICY "Progress photos read own" ON storage.objects FOR SELECT USING (
  bucket_id = 'progress-photos' AND auth.uid()::text = (storage.foldername(name))[1]
);
```

### 1.4 Design System Foundation

**Design Tokens (`src/styles/variables.css`):**
```css
:root {
  /* Color Primitives */
  --color-blue-50: #eff6ff;
  --color-blue-100: #dbeafe;
  --color-blue-200: #bfdbfe;
  --color-blue-300: #93c5fd;
  --color-blue-400: #60a5fa;
  --color-blue-500: #3b82f6;
  --color-blue-600: #2563eb;
  --color-blue-700: #1d4ed8;
  --color-blue-800: #1e40af;
  --color-blue-900: #1e3a8a;
  --color-blue-950: #172554;
  
  --color-emerald-50: #ecfdf5;
  --color-emerald-500: #10b981;
  --color-emerald-600: #059669;
  
  --color-amber-500: #f59e0b;
  --color-amber-600: #d97706;
  
  --color-red-500: #ef4444;
  --color-red-600: #dc2626;
  
  --color-purple-500: #a855f7;
  --color-purple-600: #9333ea;
  
  --color-orange-500: #f97316;
  --color-orange-600: #ea580c;
  
  --color-gray-50: #f9fafb;
  --color-gray-100: #f3f4f6;
  --color-gray-200: #e5e7eb;
  --color-gray-300: #d1d5db;
  --color-gray-400: #9ca3af;
  --color-gray-500: #6b7280;
  --color-gray-600: #4b5563;
  --color-gray-700: #374151;
  --color-gray-800: #1f2937;
  --color-gray-900: #111827;
  --color-gray-950: #030712;
  
  /* Semantic Colors (Light Theme) */
  --bg-primary: var(--color-gray-50);
  --bg-secondary: var(--color-gray-100);
  --bg-tertiary: var(--color-gray-200);
  --bg-elevated: #ffffff;
  --bg-overlay: rgba(0, 0, 0, 0.5);
  
  --fg-primary: var(--color-gray-900);
  --fg-secondary: var(--color-gray-600);
  --fg-tertiary: var(--color-gray-400);
  --fg-inverse: #ffffff;
  --fg-on-accent: #ffffff;
  
  --accent-primary: var(--color-blue-600);
  --accent-primary-hover: var(--color-blue-700);
  --accent-primary-light: var(--color-blue-100);
  --accent-secondary: var(--color-emerald-600);
  --accent-warning: var(--color-amber-500);
  --accent-danger: var(--color-red-500);
  --accent-purple: var(--color-purple-600);
  --accent-orange: var(--color-orange-500);
  
  --border-primary: var(--color-gray-200);
  --border-secondary: var(--color-gray-300);
  --border-focus: var(--color-blue-500);
  
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
  --shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  --shadow-inner: inset 0 2px 4px rgba(0, 0, 0, 0.06);
  
  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;
  
  /* Border Radius */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-full: 9999px;
  
  /* Typography */
  --font-sans: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, sans-serif;
  --font-mono: 'SF Mono', 'Monaco', 'Inconsolata', monospace;
  
  --text-xs: 11px;
  --text-sm: 13px;
  --text-base: 15px;
  --text-lg: 17px;
  --text-xl: 20px;
  --text-2xl: 24px;
  --text-3xl: 30px;
  --text-4xl: 36px;
  
  --font-normal: 400;
  --font-medium: 500;
  --font-semibold: 600;
  --font-bold: 700;
  
  --leading-tight: 1.25;
  --leading-normal: 1.5;
  --leading-relaxed: 1.625;
  
  /* Transitions */
  --transition-fast: 120ms ease;
  --transition-normal: 200ms ease;
  --transition-slow: 300ms ease;
  
  /* Z-Index */
  --z-dropdown: 100;
  --z-sticky: 200;
  --z-fixed: 300;
  --z-modal-backdrop: 400;
  --z-modal: 500;
  --z-popover: 600;
  --z-toast: 700;
  --z-tooltip: 800;
  
  /* Safe Area */
  --safe-top: env(safe-area-inset-top, 0);
  --safe-bottom: env(safe-area-inset-bottom, 0);
  --safe-left: env(safe-area-inset-left, 0);
  --safe-right: env(safe-area-inset-right, 0);
  
  /* Breakpoints */
  --bp-sm: 640px;
  --bp-md: 768px;
  --bp-lg: 1024px;
  --bp-xl: 1280px;
  --bp-2xl: 1536px;
}

/* Dark Theme */
[data-theme="dark"] {
  --bg-primary: var(--color-gray-950);
  --bg-secondary: var(--color-gray-900);
  --bg-tertiary: var(--color-gray-800);
  --bg-elevated: var(--color-gray-900);
  --bg-overlay: rgba(0, 0, 0, 0.7);
  
  --fg-primary: var(--color-gray-50);
  --fg-secondary: var(--color-gray-400);
  --fg-tertiary: var(--color-gray-600);
  --fg-inverse: var(--color-gray-900);
  
  --accent-primary: var(--color-blue-500);
  --accent-primary-hover: var(--color-blue-400);
  --accent-primary-light: var(--color-blue-900);
  --accent-secondary: var(--color-emerald-500);
  
  --border-primary: var(--color-gray-800);
  --border-secondary: var(--color-gray-700);
  --border-focus: var(--color-blue-400);
  
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -1px rgba(0, 0, 0, 0.3);
  --shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.4), 0 4px 6px -2px rgba(0, 0, 0, 0.3);
  --shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.4);
}
```

### 1.5 Authentication Flow

**Auth Pages:**
- `/auth/login` - Email/password + OAuth (Google, Apple)
- `/auth/register` - Email/password + username
- `/auth/forgot-password` - Reset email
- `/auth/reset-password` - New password from token
- `/auth/callback` - OAuth callback handler
- `/onboarding` - Multi-step: profile, goals, units, preferences

**Auth Features:**
- Email/password with validation
- Password reset via email
- Session persistence (localStorage + auto-refresh)
- OAuth providers: Google, Apple
- Email verification
- MFA support (future)

---

## Phase 2: Core Features (Weeks 4-7)

### 2.1 Exercise Library

**Database:** 200+ exercises seeded via migration script

**Components:**
```
src/components/exercise/
├── ExerciseLibrary.tsx          # Main library view
├── ExerciseCard.tsx             # Card display
├── ExerciseDetail.tsx           # Modal/detail page
├── ExerciseSearch.tsx           # Search with filters
├── ExerciseFilters.tsx          # Category, muscle, equipment, type
├── ExerciseForm.tsx             # Create/edit custom exercise
├── MuscleGroupSelector.tsx      # Visual muscle picker
├── ExerciseImportExport.tsx     # CSV/JSON import/export
└── hooks/
    ├── useExercises.ts          # TanStack Query hooks
    ├── useExerciseSearch.ts     # Debounced search
    └── useCustomExercises.ts    # User's custom exercises
```

**Features:**
- Search by name (TR/EN/NL), category, muscle group, equipment, type
- Filters: compound/isolation/machine, push/pull/legs, difficulty
- Infinite scroll pagination
- Custom exercises (user-created, private)
- Exercise detail: instructions, video, muscles, variations
- Muscle group visual selector (SVG body map)
- Favorites/starred exercises
- Recently used exercises

### 2.2 Workout Tracking

**Components:**
```
src/components/workout/
├── WorkoutSession.tsx           # Active workout view
├── WorkoutHeader.tsx            # Timer, name, actions
├── ExerciseList.tsx             # List of exercises in workout
├── ExerciseCard.tsx             # Single exercise with sets
├── SetRow.tsx                   # Individual set input
├── RestTimer.tsx                # Countdown with audio/haptic
├── SupersetGroup.tsx            # Superset visualization
├── WorkoutSummary.tsx           # Post-workout summary
├── QuickAddExercise.tsx         # Add exercise mid-workout
├── WorkoutTemplates.tsx         # Template selection
├── PreviousSets.tsx             # Show previous workout's sets
├── RPESelector.tsx              # RPE/RIR input
├── PlateCalculator.tsx          # Plate math helper
└── hooks/
    ├── useWorkoutSession.ts     # Active workout state (Zustand)
    ├── useRestTimer.ts          # Rest timer logic
    ├── useSetCalculations.ts    # 1RM, volume, suggestions
    └── useWorkoutPersistence.ts # Auto-save to IndexedDB
```

**Set Input Features:**
- Weight (kg/lb), Reps, RPE (1-10), RIR (0-10)
- Warmup set toggle
- Drop set indicator
- Failure indicator
- Rest timer auto-start on set completion
- Previous workout's values as ghost suggestions
- Plate calculator button
- Swipe actions: duplicate, delete, edit

**Rest Timer:**
- Configurable default per exercise/program
- Audio cues (30s, 10s, 5s, go)
- Haptic feedback
- Background persistence (Wake Lock API)
- Minimal overlay on lock screen

**Supersets:**
- Visual grouping with connecting lines
- Alternating rest timers
- Superset toggle in exercise header

### 2.3 Programs & Templates

**Components:**
```
src/components/programs/
├── ProgramList.tsx              # User's programs
├── ProgramCard.tsx              # Program preview
├── ProgramBuilder.tsx           # Drag-drop builder
├── ProgramDay.tsx               # Day/week view
├── ProgramExerciseRow.tsx       # Exercise in program
├── ProgramScheduler.tsx         # Calendar assignment
├── ProgramTemplates.tsx         # Pre-built templates
├── ProgramClone.tsx             # Clone public program
└── hooks/
    ├── usePrograms.ts
    ├── useProgramBuilder.ts
    └── useProgramScheduler.ts
```

**Features:**
- Weekly split (Push/Pull/Legs, Upper/Lower, Full Body, etc.)
- Linear progression programs
- Drag-drop exercise reordering
- Copy week to week
- Deload week scheduling
- Program sharing (public/private)
- Clone from community

### 2.4 History & Logs

**Components:**
```
src/components/history/
├── HistoryList.tsx              # Paginated workout history
├── HistoryFilter.tsx            # Date range, program, exercise
├── WorkoutDetail.tsx            # Full workout view
├── WorkoutEdit.tsx              # Edit completed workout
├── ExportModal.tsx              # CSV/JSON/PDF export
└── hooks/
    ├── useHistory.ts
    └── useWorkoutDetail.ts
```

---

## Phase 3: Analytics & Visualization (Weeks 8-11)

### 3.1 Charts & Statistics (Recharts)

**Components:**
```
src/components/analytics/
├── AnalyticsDashboard.tsx       # Main dashboard
├── VolumeChart.tsx              # Daily/weekly/monthly volume
├── FrequencyChart.tsx           # Workout frequency heatmap
├── ExerciseProgressChart.tsx    # Per-exercise 1RM/volume
├── MuscleGroupVolumeChart.tsx   # Volume by muscle group
├── StrengthProgressChart.tsx    # 1RM trends (Epley/Brzycki)
├── PRTable.tsx                  # Personal records table
├── ProgressiveOverload.tsx      # Overload detection
├── BodyWeightChart.tsx          # Weight trend with goal
├── MeasurementChart.tsx         # Body measurements
├── TimeRangeSelector.tsx        # 1W/1M/3M/6M/1Y/All
├── ChartContainer.tsx           # Responsive wrapper
├── ChartTooltip.tsx             # Custom tooltip
├── ChartLegend.tsx              # Interactive legend
└── hooks/
    ├── useVolumeData.ts
    ├── useFrequencyData.ts
    ├── useExerciseProgress.ts
    ├── useStrengthProgress.ts
    ├── usePRs.ts
    ├── useProgressiveOverload.ts
    └── useBodyData.ts
```

**Chart Types:**
1. **Volume Chart** - Bar/area chart, daily/weekly/monthly aggregation
2. **Frequency Heatmap** - GitHub-style calendar
3. **Exercise Progress** - Line chart: 1RM (Epley/Brzycki toggle), volume, max weight, max reps
4. **Muscle Group Volume** - Stacked bar or radar chart
5. **Strength Progress** - 1RM trends with formula selector
6. **PR Table** - All-time, yearly, monthly PRs per exercise
7. **Progressive Overload** - Detection: weight/reps/volume increase week-over-week
8. **Body Weight** - Trend line with moving average, goal line
9. **Measurements** - Multi-line chart for all measurements

### 3.2 Muscle Group Analysis

**Components:**
```
src/components/analytics/muscle/
├── MuscleMap.tsx                # Interactive SVG body map
├── MuscleHeatmap.tsx            # Volume/intensity heatmap
├── MuscleBalance.tsx            # Push/pull, upper/lower ratios
├── MuscleGroupDetail.tsx        # Drill-down per muscle
├── MuscleGroupSelector.tsx      # Clickable muscle groups
└── hooks/
    ├── useMuscleVolume.ts
    ├── useMuscleHeatmap.ts
    └── useMuscleBalance.ts
```

**Features:**
- SVG body map (front/back) with clickable muscle groups
- Color-coded by volume/frequency/intensity
- Tooltip with stats on hover
- Balance indicators: push/pull ratio, upper/lower, left/right symmetry
- Neglected muscle alerts
- Volume distribution pie chart

### 3.3 Strength Analytics (1RM, PRs, Progressive Overload)

**Calculations (`src/lib/calculations.ts`):**
```typescript
// 1RM Formulas
export function calculate1RMEpley(weight: number, reps: number): number
export function calculate1RMBrzycki(weight: number, reps: number): number
export function calculate1RMLombardi(weight: number, reps: number): number
export function calculate1RMMayhew(weight: number, reps: number): number
export function calculate1RMWendler(weight: number, reps: number): number

// Best 1RM (max of all formulas for reps 1-12)
export function calculateBest1RM(sets: Set[]): number

// Volume
export function calculateVolume(sets: Set[]): number
export function calculateVolumeLoad(sets: Set[]): number // weight * reps * sets

// Progressive Overload Detection
export function detectProgressiveOverload(
  currentWeek: Workout[],
  previousWeek: Workout[]
): OverloadResult[]

// PR Detection
export function detectPRs(workouts: Workout[]): PR[]

// Estimated Reps at Target Weight
export function estimateRepsAtWeight(currentWeight: number, currentReps: number, targetWeight: number): number

// Plateau Detection
export function detectPlateau(exerciseProgress: ExerciseProgress[]): boolean
```

### 3.4 Body Tracking

**Components:**
```
src/components/body/
├── BodyDashboard.tsx            # Main body tracking view
├── WeightLog.tsx                # Weight entry + chart
├── MeasurementsForm.tsx         # Body measurements entry
├── MeasurementsChart.tsx        # Multi-measurement chart
├── ProgressPhotos.tsx           # Photo timeline/comparison
├── PhotoComparison.tsx          # Side-by-side slider
├── BodyStats.tsx                # BMI, BMR, TDEE, FFMI
├── GoalsPanel.tsx               # Body composition goals
└── hooks/
    ├── useBodyWeight.ts
    ├── useMeasurements.ts
    ├── useProgressPhotos.ts
    └── useBodyStats.ts
```

**Features:**
- Weight logging with trend, moving average, goal projection
- 12-site body measurements (chest, waist, hips, limbs, neck)
- Progress photos with date, weight, body fat overlay
- Side-by-side photo comparison slider
- Body stats: BMI, BMR (Mifflin-St Jeor), TDEE, FFMI
- Body fat estimation (Navy method, skinfold if available)
- Goal tracking with projected achievement date

---

## Phase 4: Goals, Social & Advanced (Weeks 12-15)

### 4.1 Goals & Motivation

**Components:**
```
src/components/goals/
├── GoalsDashboard.tsx           # All goals overview
├── GoalCard.tsx                 # Individual goal progress
├── GoalForm.tsx                 # Create/edit goal
├── GoalProgressChart.tsx        # Goal trajectory
├── StreaksDisplay.tsx           # Current/longest streaks
├── BadgesGallery.tsx            # Earned/available badges
├── BadgeDetail.tsx              # Badge info + progress
├── WeeklyReport.tsx             # Auto-generated weekly summary
├── MonthlyReport.tsx            # Monthly summary
├── AchievementToast.tsx         # Celebration animations
└── hooks/
    ├── useGoals.ts
    ├── useStreaks.ts
    ├── useBadges.ts
    └── useReports.ts
```

**Goal Types:**
- Weight loss/gain (target weight, date)
- Body fat % target
- Strength: 1RM target for specific exercise
- Workout frequency (e.g., 4x/week)
- Volume target (weekly/monthly)
- Streak target (e.g., 30 days)
- Custom measurement target

**Badges System:**
- Workout milestones (10, 50, 100, 500, 1000)
- Strength milestones (bodyweight bench, 2x BW squat, etc.)
- Consistency (7, 30, 90, 365 day streaks)
- Body transformation (10kg loss, 5kg muscle gain)
- Social (first share, 10 likes, helped friend)
- Special (PR on birthday, holiday workout)

**Reports:**
- Weekly: workouts, volume, PRs, streak, body weight change
- Monthly: trends, consistency, goal progress, insights
- PDF/email export

### 4.2 Social Features

**Components:**
```
src/components/social/
├── SocialFeed.tsx               # Friends' workouts feed
├── FeedItem.tsx                 # Shared workout card
├── Profile.tsx                  # Public profile view
├── ProfileEdit.tsx              # Edit own profile
├── FriendsList.tsx              # Friends management
├── FriendRequest.tsx            # Incoming/outgoing requests
├── UserSearch.tsx               # Find users
├── Leaderboard.tsx              # Weekly/monthly/all-time
├── LeaderboardRow.tsx           # Rank entry
├── WorkoutShareModal.tsx        # Share workout flow
├── CommentsSection.tsx          # Comments on shares
└── hooks/
    ├── useSocialFeed.ts
    ├── useFriends.ts
    ├── useLeaderboards.ts
    └── useWorkoutSharing.ts
```

**Features:**
- Friend requests (send, accept, block)
- Activity feed: friends' completed workouts
- Like/comment on shared workouts
- Share workout to feed (with privacy options)
- Leaderboards: volume, workouts, streak, strength (per exercise)
- Profile: stats, badges, recent workouts, programs
- Privacy controls: public/friends only/private

### 4.3 Advanced Workout Features

**Components:**
```
src/components/workout/advanced/
├── RestTimerFullscreen.tsx      # Fullscreen rest timer
├── VoiceCues.tsx                # TTS for set/rest cues
├── PlateCalculatorModal.tsx     # Plate math
├── WarmupCalculator.tsx         # Warmup set progression
├── RestTimerWidget.tsx          # Lock screen widget (PWA)
├── LiveActivity.tsx             # iOS Live Activity support
└── hooks/
    ├── useVoiceCues.ts
    ├── usePlateCalculator.ts
    └── useWarmupCalculator.ts
```

---

## Phase 5: Polish, PWA & Deploy (Weeks 16-18)

### 5.1 Internationalization (i18n)

**Translation Files Structure:**
```
src/locales/
├── tr.json                      # Turkish (default)
├── en.json                      # English
├── nl.json                      # Dutch
└── namespaces/
    ├── common.json              # Shared UI
    ├── auth.json                # Auth pages
    ├── workout.json             # Workout tracking
    ├── exercise.json            # Exercise library
    ├── analytics.json           # Charts & stats
    ├── body.json                # Body tracking
    ├── goals.json               # Goals & badges
    ├── social.json              # Social features
    └── settings.json            # Settings
```

**i18n Features:**
- Language detector (browser/localStorage)
- RTL support ready (for future AR/HE)
- Pluralization rules per language
- Date/number formatting per locale
- Exercise names in all 3 languages
- Dynamic language switching (no reload)

### 5.2 PWA & Offline-First

**Service Worker (Workbox):**
```typescript
// vite.config.ts - PWA config
import { VitePWA } from 'vite-plugin-pwa'

VitePWA({
  registerType: 'autoUpdate',
  includeAssets: ['favicon.ico', 'robots.txt'],
  manifest: {
    name: 'Workout Tracker',
    short_name: 'Workout',
    description: 'Professional fitness tracking platform',
    theme_color: '#2563eb',
    background_color: '#ffffff',
    display: 'standalone',
    orientation: 'portrait-primary',
    scope: '/',
    start_url: '/',
    icons: [...],
    screenshots: [...],
    shortcuts: [
      { name: 'Start Workout', url: '/workout/new', icons: [...] },
      { name: 'Log Weight', url: '/body/weight', icons: [...] }
    ],
    categories: ['health', 'fitness', 'sports'],
    prefer_related_applications: false
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'supabase-api',
          expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 },
          networkTimeoutSeconds: 10,
          cacheableResponse: { statuses: [0, 200] }
        }
      },
      {
        urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/v1\/object\/public\/.*/i,
        handler: 'CacheFirst',
        options: {
          cacheName: 'supabase-storage',
          expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 }
        }
      }
    ]
  }
})
```

**Offline Strategy:**
- IndexedDB (idb) for workout data queue
- Background sync when online
- Optimistic UI updates
- Conflict resolution (server wins for auth, merge for workouts)
- Offline indicator in header
- Cache-first for static assets, network-first for API

### 5.3 Accessibility (WCAG 2.1 AA)

- Semantic HTML5
- ARIA labels, roles, live regions
- Focus management (modals, drawers)
- Keyboard navigation (Tab, Enter, Escape, arrows)
- Color contrast ratios (4.5:1 minimum)
- Reduced motion support
- Screen reader announcements for:
  - Set completion
  - Rest timer updates
  - Workout save confirmation
  - PR achievements
- Touch targets minimum 44x44px
- High contrast mode support

### 5.4 Performance Optimization

- Code splitting (React.lazy + Suspense per route)
- TanStack Query caching (stale-while-revalidate)
- Virtualized lists (react-window) for history/exercise library
- Image optimization (WebP, lazy loading, blur placeholders)
- Bundle analysis (vite-bundle-analyzer)
- Target: <3s TTI on 3G, <100KB JS gzipped initial

### 5.5 Testing Strategy

**Unit Tests (Vitest):**
- Calculations (1RM, volume, PR detection)
- Utility functions (formatting, validation)
- Hooks (useAuth, useWorkoutSession, etc.)

**Integration Tests:**
- Auth flows
- Workout CRUD
- Program builder
- Offline sync

**E2E Tests (Playwright):**
- Complete workout flow
- Program creation → workout → history
- Body tracking → goals → reports
- Social share → feed → like
- PWA install → offline workout → sync

### 5.6 GDPR Compliance

- Data export (JSON + CSV + photos ZIP)
- Data deletion (cascade delete all user data)
- Consent management (analytics, marketing)
- Privacy policy page
- Cookie policy (minimal - only essential)
- Data processing agreement with Supabase
- Right to rectification (profile edit)
- Data retention policies

### 5.7 Deployment (Vercel + Supabase)

**Vercel Config:**
```json
// vercel.json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-XSS-Protection", "value": "1; mode=block" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }
      ]
    },
    {
      "source": "/assets/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ],
  "env": {
    "VITE_SUPABASE_URL": "@supabase-url",
    "VITE_SUPABASE_ANON_KEY": "@supabase-anon-key"
  }
}
```

**Supabase Production Setup:**
- Custom domain with SSL
- Database backups (daily, point-in-time recovery)
- Read replicas for analytics queries
- Edge functions for heavy computations (1RM, reports)
- Realtime for social features
- Storage CDN for images

---

## Database Migration Strategy

### From localStorage to Supabase

```typescript
// Migration script (run once per user on first login)
async function migrateLocalStorageToSupabase(userId: string) {
  const localData = {
    workouts: JSON.parse(localStorage.getItem('wt_workouts') || '[]'),
    programs: JSON.parse(localStorage.getItem('wt_programs') || '[]'),
    history: JSON.parse(localStorage.getItem('wt_history') || '[]'),
    settings: JSON.parse(localStorage.getItem('wt_settings') || '{}'),
    bodyWeightLogs: JSON.parse(localStorage.getItem('wt_bodyweight_logs') || '[]')
  };

  // Transform and insert via Supabase
  // 1. Insert programs first
  // 2. Insert workouts/history (with program references)
  // 3. Insert body weight logs
  // 4. Update user settings
  // 5. Mark migration complete in user_settings
}
```

---

## File Structure Summary

```
/Users/yasarcekic/AI-Projeler/ilk-test/workout-tracker/
├── .github/workflows/           # CI/CD
│   ├── ci.yml                   # Lint, test, typecheck
│   └── deploy.yml               # Vercel deploy
├── supabase/
│   ├── config.toml              # Supabase config
│   ├── migrations/              # SQL migrations (numbered)
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_rls_policies.sql
│   │   ├── 003_indexes.sql
│   │   ├── 004_triggers.sql
│   │   ├── 005_storage_buckets.sql
│   │   ├── 006_exercise_seed.sql
│   │   ├── 007_badges_seed.sql
│   │   └── 008_realtime.sql
│   ├── seed/                    # Seed scripts
│   │   ├── exercises.ts         # 200+ exercises
│   │   └── badges.ts            # Badge definitions
│   └── functions/               # Edge functions
│       ├── compute-analytics/
│       ├── generate-reports/
│       └── sync-leaderboards/
├── src/                         # React app (detailed above)
├── public/                      # Static assets
├── tests/
│   ├── unit/                    # Vitest
│   ├── integration/             # Vitest + MSW
│   └── e2e/                     # Playwright
├── .env.example
├── .env.local
├── .env.production
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts           # If using Tailwind
├── eslint.config.js
├── prettier.config.js
├── index.html
└── README.md
```

---

## Phase Checklist & Testing Criteria

### Phase 1: Infrastructure ✓
- [ ] React + TS + Vite project builds
- [ ] Supabase project created, schema applied
- [ ] Auth flow: login, register, reset password, OAuth
- [ ] Theme system: light/dark/system, persists
- [ ] i18n: 3 languages, switching works
- [ ] PWA: manifest, service worker registers
- [ ] Design system components render correctly
- [ ] ESLint/Prettier/TypeScript pass

### Phase 2: Core Features ✓
- [ ] Exercise library: 200+ exercises, search, filters, custom exercises
- [ ] Workout tracking: sets/reps/weight/RPE/RIR, rest timer, supersets
- [ ] Programs: builder, scheduler, templates, clone
- [ ] History: list, filter, detail, edit, export
- [ ] All data persists to Supabase
- [ ] RLS policies enforce ownership
- [ ] Offline: workout can be completed offline, syncs when online

### Phase 3: Analytics ✓
- [ ] Charts render: volume, frequency, exercise progress, muscle groups
- [ ] 1RM calculations: Epley, Brzycki, selectable
- [ ] PR detection works (all-time, yearly, monthly)
- [ ] Progressive overload detection highlights improvements
- [ ] Muscle map: interactive, heatmap, balance indicators
- [ ] Body tracking: weight, measurements, photos, stats
- [ ] Date range selector updates all charts

### Phase 4: Social & Advanced ✓
- [ ] Goals: create, track, achieve, celebrate
- [ ] Streaks: workout, active days, logging
- [ ] Badges: earn, display, progress
- [ ] Reports: weekly/monthly, PDF export
- [ ] Friends: request, accept, block
- [ ] Feed: friends' workouts, like, comment
- [ ] Leaderboards: weekly/monthly/all-time, multiple metrics
- [ ] Profile: public view, privacy settings
- [ ] Advanced: voice cues, plate calc, warmup calc

### Phase 5: Polish ✓
- [ ] All 3 languages complete
- [ ] PWA: installable, offline-first, background sync
- [ ] Accessibility: WCAG 2.1 AA audit passes
- [ ] Performance: Lighthouse >90 all categories
- [ ] GDPR: export, delete, consent
- [ ] Deploy: Vercel + Supabase production
- [ ] Monitoring: error tracking, analytics
- [ ] Documentation: README, API docs, contribution guide

---

## Estimated Timeline

| Phase | Weeks | Focus |
|-------|-------|-------|
| 1 | 1-3 | Infrastructure, Auth, Design System, Database |
| 2 | 4-7 | Exercise Library, Workout Tracking, Programs, History |
| 3 | 8-11 | Charts, 1RM/PR, Muscle Maps, Body Tracking |
| 4 | 12-15 | Goals, Badges, Social, Leaderboards, Advanced Features |
| 5 | 16-18 | i18n, PWA, Accessibility, Performance, GDPR, Deploy |

**Total: ~18 weeks (4.5 months)**

---

## Risk Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Supabase pricing at scale | High | Monitor usage, optimize queries, use edge functions |
| Offline sync conflicts | Medium | Last-write-wins with user notification, manual merge option |
| i18n maintenance burden | Medium | Automated extraction, CI checks for missing keys |
| Chart performance with large datasets | Medium | Data aggregation in DB, pagination, virtualization |
| PWA iOS limitations | Medium | Test early, provide native app alternative later |
| Exercise DB accuracy | Low | Community verification, moderation queue |

---

## Success Metrics

- **Technical**: <3s TTI, >90 Lighthouse, <0.1% crash rate
- **User**: 40%+ DAU/MAU, 3+ workouts/week average
- **Retention**: Day 1: 40%, Day 7: 20%, Day 30: 10%
- **Engagement**: 80%+ workouts use rest timer, 50%+ share workouts
- **Monetization readiness**: Architecture supports freemium/pro tiers

---

*Generated: 2026-12-07*
*Project: Workout Tracker - Professional Fitness Platform*
