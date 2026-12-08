-- ============================================
-- MIGRATION 005: ROW LEVEL SECURITY (RLS)
-- Her kullanıcı sadece KENDİ verilerini görebilir
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE body_weight_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE body_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE personal_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE workout_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_exercises ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PROFILES POLICIES
-- ============================================

-- Users can view their own profile
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Users can insert their own profile (on signup)
CREATE POLICY "profiles_insert_own" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================
-- USER SETTINGS POLICIES
-- ============================================

CREATE POLICY "user_settings_select_own" ON user_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "user_settings_upsert_own" ON user_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_settings_update_own" ON user_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- ============================================
-- BODY TRACKING POLICIES
-- ============================================

CREATE POLICY "body_weight_logs_select_own" ON body_weight_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "body_weight_logs_insert_own" ON body_weight_logs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "body_weight_logs_update_own" ON body_weight_logs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "body_weight_logs_delete_own" ON body_weight_logs
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "body_measurements_select_own" ON body_measurements
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "body_measurements_insert_own" ON body_measurements
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "body_measurements_update_own" ON body_measurements
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "body_measurements_delete_own" ON body_measurements
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "progress_photos_select_own" ON progress_photos
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "progress_photos_insert_own" ON progress_photos
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "progress_photos_update_own" ON progress_photos
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "progress_photos_delete_own" ON progress_photos
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- EXERCISES POLICIES
-- ============================================

-- Everyone can read non-custom exercises (official library)
CREATE POLICY "exercises_select_public" ON exercises
  FOR SELECT USING (is_custom = FALSE);

-- Users can read their own custom exercises
CREATE POLICY "exercises_select_own_custom" ON exercises
  FOR SELECT USING (is_custom = TRUE AND created_by = auth.uid());

-- Users can create custom exercises
CREATE POLICY "exercises_insert_custom" ON exercises
  FOR INSERT WITH CHECK (is_custom = TRUE AND created_by = auth.uid());

-- Users can update their own custom exercises
CREATE POLICY "exercises_update_own_custom" ON exercises
  FOR UPDATE USING (is_custom = TRUE AND created_by = auth.uid());

-- Users can delete their own custom exercises
CREATE POLICY "exercises_delete_own_custom" ON exercises
  FOR DELETE USING (is_custom = TRUE AND created_by = auth.uid());

-- ============================================
-- WORKOUTS POLICIES
-- ============================================

CREATE POLICY "workouts_select_own" ON workouts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "workouts_insert_own" ON workouts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "workouts_update_own" ON workouts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "workouts_delete_own" ON workouts
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- WORKOUT EXERCISES POLICIES
-- ============================================

CREATE POLICY "workout_exercises_select_own" ON workout_exercises
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM workouts w WHERE w.id = workout_exercises.workout_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "workout_exercises_insert_own" ON workout_exercises
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM workouts w WHERE w.id = workout_exercises.workout_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "workout_exercises_update_own" ON workout_exercises
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM workouts w WHERE w.id = workout_exercises.workout_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "workout_exercises_delete_own" ON workout_exercises
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM workouts w WHERE w.id = workout_exercises.workout_id AND w.user_id = auth.uid()
    )
  );

-- ============================================
-- WORKOUT SETS POLICIES
-- ============================================

CREATE POLICY "workout_sets_select_own" ON workout_sets
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM workout_exercises we
      JOIN workouts w ON w.id = we.workout_id
      WHERE we.id = workout_sets.workout_exercise_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "workout_sets_insert_own" ON workout_sets
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_exercises we
      JOIN workouts w ON w.id = we.workout_id
      WHERE we.id = workout_sets.workout_exercise_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "workout_sets_update_own" ON workout_sets
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM workout_exercises we
      JOIN workouts w ON w.id = we.workout_id
      WHERE we.id = workout_sets.workout_exercise_id AND w.user_id = auth.uid()
    )
  );

CREATE POLICY "workout_sets_delete_own" ON workout_sets
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM workout_exercises we
      JOIN workouts w ON w.id = we.workout_id
      WHERE we.id = workout_sets.workout_exercise_id AND w.user_id = auth.uid()
    )
  );

-- ============================================
-- PROGRAMS POLICIES
-- ============================================

CREATE POLICY "programs_select_own" ON programs
  FOR SELECT USING (auth.uid() = user_id);

-- Users can also read official templates
CREATE POLICY "programs_select_templates" ON programs
  FOR SELECT USING (is_template = TRUE AND is_official = TRUE);

CREATE POLICY "programs_insert_own" ON programs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "programs_update_own" ON programs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "programs_delete_own" ON programs
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- PROGRAM DAYS POLICIES
-- ============================================

CREATE POLICY "program_days_select_own" ON program_days
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM programs p WHERE p.id = program_days.program_id AND p.user_id = auth.uid()
    )
  );

-- Also allow reading template days
CREATE POLICY "program_days_select_templates" ON program_days
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM programs p WHERE p.id = program_days.program_id AND p.is_template = TRUE AND p.is_official = TRUE
    )
  );

CREATE POLICY "program_days_insert_own" ON program_days
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM programs p WHERE p.id = program_days.program_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "program_days_update_own" ON program_days
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM programs p WHERE p.id = program_days.program_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "program_days_delete_own" ON program_days
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM programs p WHERE p.id = program_days.program_id AND p.user_id = auth.uid()
    )
  );

-- ============================================
-- PROGRAM EXERCISES POLICIES
-- ============================================

CREATE POLICY "program_exercises_select_own" ON program_exercises
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM program_days pd
      JOIN programs p ON p.id = pd.program_id
      WHERE pd.id = program_exercises.program_day_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "program_exercises_select_templates" ON program_exercises
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM program_days pd
      JOIN programs p ON p.id = pd.program_id
      WHERE pd.id = program_exercises.program_day_id AND p.is_template = TRUE AND p.is_official = TRUE
    )
  );

CREATE POLICY "program_exercises_insert_own" ON program_exercises
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM program_days pd
      JOIN programs p ON p.id = pd.program_id
      WHERE pd.id = program_exercises.program_day_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "program_exercises_update_own" ON program_exercises
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM program_days pd
      JOIN programs p ON p.id = pd.program_id
      WHERE pd.id = program_exercises.program_day_id AND p.user_id = auth.uid()
    )
  );

CREATE POLICY "program_exercises_delete_own" ON program_exercises
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM program_days pd
      JOIN programs p ON p.id = pd.program_id
      WHERE pd.id = program_exercises.program_day_id AND p.user_id = auth.uid()
    )
  );

-- ============================================
-- PERSONAL RECORDS POLICIES
-- ============================================

CREATE POLICY "personal_records_select_own" ON personal_records
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "personal_records_insert_own" ON personal_records
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================
-- GOALS POLICIES
-- ============================================

CREATE POLICY "goals_select_own" ON goals
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "goals_insert_own" ON goals
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "goals_update_own" ON goals
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "goals_delete_own" ON goals
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- STREAKS POLICIES
-- ============================================

CREATE POLICY "streaks_select_own" ON streaks
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "streaks_upsert_own" ON streaks
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "streaks_update_own" ON streaks
  FOR UPDATE USING (auth.uid() = user_id);

-- ============================================
-- BADGES POLICIES
-- ============================================

CREATE POLICY "badges_select_own" ON badges
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "badges_insert_own" ON badges
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Badge definitions are public read
CREATE POLICY "badge_definitions_select_all" ON badge_definitions
  FOR SELECT USING (TRUE);

-- ============================================
-- FRIENDS POLICIES
-- ============================================

-- Users can see their own friend relationships
CREATE POLICY "friends_select_own" ON friends
  FOR SELECT USING (auth.uid() = user_id OR auth.uid() = friend_id);

-- Users can send friend requests
CREATE POLICY "friends_insert_own" ON friends
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can accept/reject requests sent to them
CREATE POLICY "friends_update_received" ON friends
  FOR UPDATE USING (auth.uid() = friend_id);

-- Users can delete their own friend relationships
CREATE POLICY "friends_delete_own" ON friends
  FOR DELETE USING (auth.uid() = user_id OR auth.uid() = friend_id);

-- ============================================
-- ACTIVITY FEED POLICIES
-- ============================================

CREATE POLICY "activity_feed_select_own" ON activity_feed
  FOR SELECT USING (auth.uid() = user_id);

-- Friends can see public activities
CREATE POLICY "activity_feed_select_friends_public" ON activity_feed
  FOR SELECT USING (
    is_public = TRUE AND
    EXISTS (
      SELECT 1 FROM friends f
      WHERE f.user_id = auth.uid() AND f.friend_id = activity_feed.user_id AND f.status = 'accepted'
    )
  );

CREATE POLICY "activity_feed_insert_own" ON activity_feed
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================
-- WORKOUT TEMPLATES POLICIES
-- ============================================

-- Everyone can read official templates
CREATE POLICY "workout_templates_select_official" ON workout_templates
  FOR SELECT USING (is_official = TRUE);

-- Users can read their own templates
CREATE POLICY "workout_templates_select_own" ON workout_templates
  FOR SELECT USING (auth.uid() = created_by);

-- Users can create their own templates
CREATE POLICY "workout_templates_insert_own" ON workout_templates
  FOR INSERT WITH CHECK (auth.uid() = created_by AND is_official = FALSE);

CREATE POLICY "workout_templates_update_own" ON workout_templates
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "workout_templates_delete_own" ON workout_templates
  FOR DELETE USING (auth.uid() = created_by);

-- ============================================
-- TEMPLATE DAYS POLICIES
-- ============================================

CREATE POLICY "template_days_select_official" ON template_days
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM workout_templates wt WHERE wt.id = template_days.template_id AND wt.is_official = TRUE
    )
  );

CREATE POLICY "template_days_select_own" ON template_days
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM workout_templates wt WHERE wt.id = template_days.template_id AND wt.created_by = auth.uid()
    )
  );

CREATE POLICY "template_days_insert_own" ON template_days
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM workout_templates wt WHERE wt.id = template_days.template_id AND wt.created_by = auth.uid()
    )
  );

-- ============================================
-- TEMPLATE EXERCISES POLICIES
-- ============================================

CREATE POLICY "template_exercises_select_official" ON template_exercises
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM template_days td
      JOIN workout_templates wt ON wt.id = td.template_id
      WHERE td.id = template_exercises.template_day_id AND wt.is_official = TRUE
    )
  );

CREATE POLICY "template_exercises_select_own" ON template_exercises
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM template_days td
      JOIN workout_templates wt ON wt.id = td.template_id
      WHERE td.id = template_exercises.template_day_id AND wt.created_by = auth.uid()
    )
  );

CREATE POLICY "template_exercises_insert_own" ON template_exercises
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM template_days td
      JOIN workout_templates wt ON wt.id = td.template_id
      WHERE td.id = template_exercises.template_day_id AND wt.created_by = auth.uid()
    )
  );