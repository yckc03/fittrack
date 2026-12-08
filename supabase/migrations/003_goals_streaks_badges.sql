-- ============================================
-- MIGRATION 003: GOALS, STREAKS, BADGES
-- ============================================

-- Goals
CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type goal_type NOT NULL,
  target_value DECIMAL(10,2) NOT NULL,
  current_value DECIMAL(10,2) DEFAULT 0,
  unit TEXT NOT NULL,
  exercise_id UUID REFERENCES exercises(id) ON DELETE SET NULL,
  muscle_group muscle_group,
  deadline DATE,
  is_active BOOLEAN DEFAULT TRUE,
  achieved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_goals_user_id ON goals(user_id);
CREATE INDEX idx_goals_is_active ON goals(is_active);
CREATE INDEX idx_goals_type ON goals(type);

-- Streaks
CREATE TABLE streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type streak_type NOT NULL,
  current_count INTEGER DEFAULT 0,
  longest_count INTEGER DEFAULT 0,
  last_workout_date DATE,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, type)
);

CREATE INDEX idx_streaks_user_id ON streaks(user_id);

-- Badges
CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  badge_key TEXT NOT NULL,
  name TEXT NOT NULL,
  name_en TEXT,
  name_nl TEXT,
  description TEXT,
  description_en TEXT,
  description_nl TEXT,
  category badge_category NOT NULL,
  rarity badge_rarity NOT NULL DEFAULT 'common',
  icon TEXT NOT NULL,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB,
  UNIQUE(user_id, badge_key)
);

CREATE INDEX idx_badges_user_id ON badges(user_id);
CREATE INDEX idx_badges_category ON badges(category);

-- Badge definitions (static reference table)
CREATE TABLE badge_definitions (
  badge_key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_en TEXT,
  name_nl TEXT,
  description TEXT,
  description_en TEXT,
  description_nl TEXT,
  category badge_category NOT NULL,
  rarity badge_rarity NOT NULL DEFAULT 'common',
  icon TEXT NOT NULL,
  criteria JSONB NOT NULL
);

-- Insert default badge definitions
INSERT INTO badge_definitions (badge_key, name, name_en, name_nl, description, description_en, description_nl, category, rarity, icon, criteria) VALUES
-- Strength badges
('first_workout', 'İlk Antrenman', 'First Workout', 'Eerste Training', 'İlk antrenmanını tamamladın', 'Completed your first workout', 'Je eerste training voltooid', 'strength', 'common', '🏋️', '{"workouts_completed": 1}'),
('workout_10', '10 Antrenman', '10 Workouts', '10 Trainingen', '10 antrenman tamamladın', 'Completed 10 workouts', '10 trainingen voltooid', 'strength', 'common', '💪', '{"workouts_completed": 10}'),
('workout_50', '50 Antrenman', '50 Workouts', '50 Trainingen', '50 antrenman tamamladın', 'Completed 50 workouts', '50 trainingen voltooid', 'strength', 'uncommon', '🔥', '{"workouts_completed": 50}'),
('workout_100', 'Yüz Antrenman', '100 Workouts', '100 Trainingen', '100 antrenman tamamladın', 'Completed 100 workouts', '100 trainingen voltooid', 'strength', 'rare', '💯', '{"workouts_completed": 100}'),
('workout_500', 'Beş Yüz Antrenman', '500 Workouts', '500 Trainingen', '500 antrenman tamamladın', 'Completed 500 workouts', '500 trainingen voltooid', 'strength', 'epic', '🏆', '{"workouts_completed": 500}'),
('workout_1000', 'Bin Antrenman', '1000 Workouts', '1000 Trainingen', '1000 antrenman tamamladın', 'Completed 1000 workouts', '1000 trainingen voltooid', 'strength', 'legendary', '👑', '{"workouts_completed": 1000}'),

-- Consistency badges
('streak_3', '3 Gün Serisi', '3 Day Streak', '3 Dagen Streak', '3 gün üst üste antrenman', 'Worked out 3 days in a row', '3 dagen op rij getraind', 'consistency', 'common', '📅', '{"streak_days": 3}'),
('streak_7', 'Haftalık Serisi', 'Week Streak', 'Weekstreak', '7 gün üst üste antrenman', 'Worked out 7 days in a row', '7 dagen op rij getraind', 'consistency', 'uncommon', '🗓️', '{"streak_days": 7}'),
('streak_30', 'Aylık Serisi', 'Month Streak', 'Maandstreak', '30 gün üst üste antrenman', 'Worked out 30 days in a row', '30 dagen op rij getraind', 'consistency', 'rare', '📆', '{"streak_days": 30}'),
('streak_100', 'Yüz Gün Serisi', '100 Day Streak', '100 Dagen Streak', '100 gün üst üste antrenman', 'Worked out 100 days in a row', '100 dagen op rij getraind', 'consistency', 'epic', '🏅', '{"streak_days": 100}'),
('streak_365', 'Yıllık Serisi', 'Year Streak', 'Jaarstreak', '365 gün üst üste antrenman', 'Worked out 365 days in a row', '365 dagen op rij getraind', 'consistency', 'legendary', '🌟', '{"streak_days": 365}'),

-- Volume badges
('volume_1000', '1000 kg Hacim', '1000kg Volume', '1000kg Volume', 'Tek antrenmanda 1000 kg hacim', '1000kg volume in single workout', '1000kg volume in één training', 'volume', 'common', '📊', '{"single_workout_volume_kg": 1000}'),
('volume_5000', '5000 kg Hacim', '5000kg Volume', '5000kg Volume', 'Tek antrenmanda 5000 kg hacim', '5000kg volume in single workout', '5000kg volume in één training', 'volume', 'uncommon', '📈', '{"single_workout_volume_kg": 5000}'),
('volume_10000', '10000 kg Hacim', '10000kg Volume', '10000kg Volume', 'Tek antrenmanda 10000 kg hacim', '10000kg volume in single workout', '10000kg volume in één training', 'volume', 'rare', '🚀', '{"single_workout_volume_kg": 10000}'),

-- Body badges
('weight_loss_5', '5 kg Kaybettin', 'Lost 5kg', '5kg Kwijt', '5 kg verdin', 'Lost 5kg body weight', '5kg lichaamsgewicht verloren', 'body', 'uncommon', '⚖️', '{"weight_lost_kg": 5}'),
('weight_loss_10', '10 kg Kaybettin', 'Lost 10kg', '10kg Kwijt', '10 kg verdin', 'Lost 10kg body weight', '10kg lichaamsgewicht verloren', 'body', 'rare', '🦋', '{"weight_lost_kg": 10}'),
('weight_gain_5', '5 kg Kazandın', 'Gained 5kg', '5kg Gewonnen', '5 kg kas/yakın kazandın', 'Gained 5kg body weight', '5kg lichaamsgewicht gewonnen', 'body', 'uncommon', '📦', '{"weight_gained_kg": 5}'),
('weight_gain_10', '10 kg Kazandın', 'Gained 10kg', '10kg Gewonnen', '10 kg kas/yakın kazandın', 'Gained 10kg body weight', '10kg lichaamsgewicht gewonnen', 'body', 'rare', '🏋️‍♂️', '{"weight_gained_kg": 10}'),

-- PR badges
('first_pr', 'İlk Kişisel Rekor', 'First PR', 'Eerste PR', 'İlk kişisel rekorunu kırdın', 'Broke your first personal record', 'Je eerste persoonlijk record verbroken', 'strength', 'common', '⭐', '{"prs_count": 1}'),
('pr_10', '10 Kişisel Rekor', '10 PRs', '10 PRs', '10 kişisel rekor kırdın', 'Broke 10 personal records', '10 persoonlijke records verbroken', 'strength', 'uncommon', '🌟', '{"prs_count": 10}'),
('pr_50', '50 Kişisel Rekor', '50 PRs', '50 PRs', '50 kişisel rekor kırdın', 'Broke 50 personal records', '50 persoonlijke records verbroken', 'strength', 'rare', '💎', '{"prs_count": 50}'),
('bench_100', 'Bench 100kg', 'Bench 100kg', 'Bench 100kg', 'Bench press 100 kg kaldırdın', 'Benched 100kg', 'Bench press 100kg getild', 'strength', 'rare', '🏋️', '{"exercise": "Bench Press", "weight_kg": 100}'),
('squat_140', 'Squat 140kg', 'Squat 140kg', 'Squat 140kg', 'Squat 140 kg kaldırdın', 'Squatted 140kg', 'Squat 140kg getild', 'strength', 'rare', '🦵', '{"exercise": "Squat", "weight_kg": 140}'),
('deadlift_180', 'Deadlift 180kg', 'Deadlift 180kg', 'Deadlift 180kg', 'Deadlift 180 kg kaldırdın', 'Deadlifted 180kg', 'Deadlift 180kg getild', 'strength', 'rare', '💀', '{"exercise": "Deadlift", "weight_kg": 180}'),

-- Social badges
('first_friend', 'İlk Arkadaş', 'First Friend', 'Eerste Vriend', 'İlk arkadaşını ekledin', 'Added your first friend', 'Je eerste vriend toegevoegd', 'social', 'common', '🤝', '{"friends_count": 1}'),
('friend_10', '10 Arkadaş', '10 Friends', '10 Vrienden', '10 arkadaşın var', 'Have 10 friends', '10 vrienden hebben', 'social', 'uncommon', '👥', '{"friends_count": 10}'),
('shared_workout', 'Antrenman Paylaştı', 'Shared Workout', 'Training Gedeeld', 'İlk antrenmanını paylaştın', 'Shared your first workout', 'Je eerste training gedeeld', 'social', 'common', '📤', '{"workouts_shared": 1}');

-- Updated at triggers
CREATE TRIGGER update_goals_updated_at BEFORE UPDATE ON goals FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_streaks_updated_at BEFORE UPDATE ON streaks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_badges_updated_at BEFORE UPDATE ON badges FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();