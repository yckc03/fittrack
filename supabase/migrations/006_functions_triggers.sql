-- ============================================
-- MIGRATION 006: FUNCTIONS & TRIGGERS
-- 1RM calculations, PR detection, streak updates, badge awards
-- ============================================

-- 1RM Calculation Function
CREATE OR REPLACE FUNCTION calculate_1rm(
  weight_kg DECIMAL,
  reps INTEGER,
  formula TEXT DEFAULT 'epley'
)
RETURNS DECIMAL AS $$
DECLARE
  result DECIMAL;
BEGIN
  IF weight_kg IS NULL OR reps IS NULL OR reps <= 0 THEN
    RETURN NULL;
  END IF;

  CASE formula
    WHEN 'epley' THEN
      result := weight_kg * (1 + reps / 30.0);
    WHEN 'brzycki' THEN
      result := weight_kg * 36.0 / (37.0 - reps);
    WHEN 'lombardi' THEN
      result := weight_kg * POWER(reps, 0.10);
    WHEN 'mayhew' THEN
      result := (100.0 * weight_kg) / (52.2 + 41.9 * EXP(-0.055 * reps));
    WHEN 'wendler' THEN
      result := weight_kg * (1 + reps / 40.0);
    ELSE
      result := weight_kg * (1 + reps / 30.0);
  END CASE;

  RETURN ROUND(result, 1);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Calculate all 1RM formulas at once
CREATE OR REPLACE FUNCTION calculate_all_1rms(
  weight_kg DECIMAL,
  reps INTEGER
)
RETURNS TABLE (
  epley_1rm DECIMAL,
  brzycki_1rm DECIMAL,
  lombardi_1rm DECIMAL,
  mayhew_1rm DECIMAL,
  wendler_1rm DECIMAL,
  average_1rm DECIMAL
) AS $$
BEGIN
  RETURN QUERY SELECT
    calculate_1rm(weight_kg, reps, 'epley'),
    calculate_1rm(weight_kg, reps, 'brzycki'),
    calculate_1rm(weight_kg, reps, 'lombardi'),
    calculate_1rm(weight_kg, reps, 'mayhew'),
    calculate_1rm(weight_kg, reps, 'wendler'),
    ROUND((
      calculate_1rm(weight_kg, reps, 'epley') +
      calculate_1rm(weight_kg, reps, 'brzycki') +
      calculate_1rm(weight_kg, reps, 'lombardi') +
      calculate_1rm(weight_kg, reps, 'mayhew') +
      calculate_1rm(weight_kg, reps, 'wendler')
    ) / 5, 1);
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PR DETECTION & CREATION
-- ============================================

CREATE OR REPLACE FUNCTION check_and_create_prs(p_workout_id UUID)
RETURNS VOID AS $$
DECLARE
  v_workout RECORD;
  v_exercise RECORD;
  v_set RECORD;
  v_existing_pr RECORD;
  v_1rms RECORD;
BEGIN
  -- Get workout
  SELECT * INTO v_workout FROM workouts WHERE id = p_workout_id;
  IF v_workout IS NULL THEN RETURN; END IF;

  -- Loop through exercises in workout
  FOR v_exercise IN
    SELECT we.*, e.name as exercise_name, e.id as exercise_id
    FROM workout_exercises we
    JOIN exercises e ON e.id = we.exercise_id
    WHERE we.workout_id = p_workout_id
  LOOP
    -- Loop through completed sets
    FOR v_set IN
      SELECT * FROM workout_sets
      WHERE workout_exercise_id = v_exercise.id AND completed = TRUE
    LOOP
      -- Calculate 1RMs
      SELECT * INTO v_1rms FROM calculate_all_1rms(v_set.weight_kg, v_set.reps);

      -- Check Weight PR
      IF v_set.weight_kg IS NOT NULL THEN
        SELECT * INTO v_existing_pr
        FROM personal_records
        WHERE user_id = v_workout.user_id
          AND exercise_id = v_exercise.exercise_id
          AND record_type = 'weight'
        ORDER BY value DESC LIMIT 1;

        IF v_existing_pr IS NULL OR v_set.weight_kg > v_existing_pr.value THEN
          INSERT INTO personal_records (user_id, exercise_id, record_type, value, weight_kg, reps, set_id, workout_id, achieved_at)
          VALUES (v_workout.user_id, v_exercise.exercise_id, 'weight', v_set.weight_kg, v_set.weight_kg, v_set.reps, v_set.id, p_workout_id, NOW())
          ON CONFLICT DO NOTHING;

          -- Create activity
          INSERT INTO activity_feed (user_id, type, title, description, metadata, is_public)
          VALUES (v_workout.user_id, 'pr_achieved',
            'Yeni Ağırlık Rekoru: ' || v_exercise.exercise_name,
            v_set.weight_kg || ' kg x ' || v_set.reps || ' tekrar',
            jsonb_build_object('exercise_id', v_exercise.exercise_id, 'pr_type', 'weight', 'value', v_set.weight_kg),
            FALSE);
        END IF;
      END IF;

      -- Check Reps PR
      IF v_set.reps IS NOT NULL AND v_set.weight_kg IS NOT NULL THEN
        SELECT * INTO v_existing_pr
        FROM personal_records
        WHERE user_id = v_workout.user_id
          AND exercise_id = v_exercise.exercise_id
          AND record_type = 'reps'
        ORDER BY value DESC LIMIT 1;

        IF v_existing_pr IS NULL OR v_set.reps > v_existing_pr.value THEN
          INSERT INTO personal_records (user_id, exercise_id, record_type, value, weight_kg, reps, set_id, workout_id, achieved_at)
          VALUES (v_workout.user_id, v_exercise.exercise_id, 'reps', v_set.reps, v_set.weight_kg, v_set.reps, v_set.id, p_workout_id, NOW())
          ON CONFLICT DO NOTHING;
        END IF;
      END IF;

      -- Check Volume PR (weight * reps)
      IF v_set.weight_kg IS NOT NULL AND v_set.reps IS NOT NULL THEN
        DECLARE v_volume DECIMAL := v_set.weight_kg * v_set.reps;
        BEGIN
          SELECT * INTO v_existing_pr
          FROM personal_records
          WHERE user_id = v_workout.user_id
            AND exercise_id = v_exercise.exercise_id
            AND record_type = 'volume'
          ORDER BY value DESC LIMIT 1;

          IF v_existing_pr IS NULL OR v_volume > v_existing_pr.value THEN
            INSERT INTO personal_records (user_id, exercise_id, record_type, value, weight_kg, reps, set_id, workout_id, achieved_at)
            VALUES (v_workout.user_id, v_exercise.exercise_id, 'volume', v_volume, v_set.weight_kg, v_set.reps, v_set.id, p_workout_id, NOW())
            ON CONFLICT DO NOTHING;
          END IF;
        END;
      END IF;

      -- Check 1RM PRs (Epley)
      IF v_1rms.epley_1rm IS NOT NULL THEN
        SELECT * INTO v_existing_pr
        FROM personal_records
        WHERE user_id = v_workout.user_id
          AND exercise_id = v_exercise.exercise_id
          AND record_type = '1rm_epley'
        ORDER BY value DESC LIMIT 1;

        IF v_existing_pr IS NULL OR v_1rms.epley_1rm > v_existing_pr.value THEN
          INSERT INTO personal_records (user_id, exercise_id, record_type, value, weight_kg, reps, set_id, workout_id, achieved_at)
          VALUES (v_workout.user_id, v_exercise.exercise_id, '1rm_epley', v_1rms.epley_1rm, v_set.weight_kg, v_set.reps, v_set.id, p_workout_id, NOW())
          ON CONFLICT DO NOTHING;

          INSERT INTO activity_feed (user_id, type, title, description, metadata, is_public)
          VALUES (v_workout.user_id, 'pr_achieved',
            'Yeni 1RM Rekoru (Epley): ' || v_exercise.exercise_name,
            'Tahmini 1RM: ' || v_1rms.epley_1rm || ' kg',
            jsonb_build_object('exercise_id', v_exercise.exercise_id, 'pr_type', '1rm_epley', 'value', v_1rms.epley_1rm),
            FALSE);
        END IF;
      END IF;

      -- Check 1RM PRs (Brzycki)
      IF v_1rms.brzycki_1rm IS NOT NULL THEN
        SELECT * INTO v_existing_pr
        FROM personal_records
        WHERE user_id = v_workout.user_id
          AND exercise_id = v_exercise.exercise_id
          AND record_type = '1rm_brzycki'
        ORDER BY value DESC LIMIT 1;

        IF v_existing_pr IS NULL OR v_1rms.brzycki_1rm > v_existing_pr.value THEN
          INSERT INTO personal_records (user_id, exercise_id, record_type, value, weight_kg, reps, set_id, workout_id, achieved_at)
          VALUES (v_workout.user_id, v_exercise.exercise_id, '1rm_brzycki', v_1rms.brzycki_1rm, v_set.weight_kg, v_set.reps, v_set.id, p_workout_id, NOW())
          ON CONFLICT DO NOTHING;
        END IF;
      END IF;
    END LOOP;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- STREAK UPDATE FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION update_streaks(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
  v_last_workout DATE;
  v_today DATE := CURRENT_DATE;
  v_yesterday DATE := CURRENT_DATE - 1;
  v_streak RECORD;
BEGIN
  -- Get last completed workout date
  SELECT completed_at::DATE INTO v_last_workout
  FROM workouts
  WHERE user_id = p_user_id AND status = 'completed'
  ORDER BY completed_at DESC LIMIT 1;

  IF v_last_workout IS NULL THEN RETURN; END IF;

  -- Update workout_days streak
  SELECT * INTO v_streak FROM streaks WHERE user_id = p_user_id AND type = 'workout_days';
  IF v_streak IS NULL THEN
    INSERT INTO streaks (user_id, type, current_count, longest_count, last_workout_date)
    VALUES (p_user_id, 'workout_days', 1, 1, v_last_workout);
  ELSE
    IF v_last_workout = v_streak.last_workout_date THEN
      -- Same day, do nothing
      RETURN;
    ELSIF v_last_workout = v_streak.last_workout_date + 1 THEN
      -- Consecutive day
      UPDATE streaks
      SET current_count = current_count + 1,
          longest_count = GREATEST(longest_count, current_count + 1),
          last_workout_date = v_last_workout,
          updated_at = NOW()
      WHERE user_id = p_user_id AND type = 'workout_days';
    ELSE
      -- Streak broken
      UPDATE streaks
      SET current_count = 1,
          last_workout_date = v_last_workout,
          updated_at = NOW()
      WHERE user_id = p_user_id AND type = 'workout_days';
    END IF;
  END IF;

  -- Update workout_weeks streak
  SELECT * INTO v_streak FROM streaks WHERE user_id = p_user_id AND type = 'workout_weeks';
  IF v_streak IS NULL THEN
    INSERT INTO streaks (user_id, type, current_count, longest_count, last_workout_date)
    VALUES (p_user_id, 'workout_weeks', 1, 1, v_last_workout);
  ELSE
    DECLARE v_week_start DATE := v_last_workout - (EXTRACT(DOW FROM v_last_workout)::INT) + 1;
    DECLARE v_last_week_start DATE := v_streak.last_workout_date - (EXTRACT(DOW FROM v_streak.last_workout_date)::INT) + 1;
    BEGIN
      IF v_week_start = v_last_week_start THEN
        RETURN;
      ELSIF v_week_start = v_last_week_start + 7 THEN
        UPDATE streaks
        SET current_count = current_count + 1,
            longest_count = GREATEST(longest_count, current_count + 1),
            last_workout_date = v_last_workout,
            updated_at = NOW()
        WHERE user_id = p_user_id AND type = 'workout_weeks';
      ELSE
        UPDATE streaks
        SET current_count = 1,
            last_workout_date = v_last_workout,
            updated_at = NOW()
        WHERE user_id = p_user_id AND type = 'workout_weeks';
      END IF;
    END;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- BADGE AWARD FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION check_and_award_badges(p_user_id UUID)
RETURNS VOID AS $$
DECLARE
  v_workout_count INT;
  v_streak_days INT;
  v_max_volume DECIMAL;
  v_weight_change DECIMAL;
  v_pr_count INT;
  v_friends_count INT;
  v_badge_def RECORD;
  v_earned_badges TEXT[];
BEGIN
  -- Get stats
  SELECT COUNT(*) INTO v_workout_count FROM workouts WHERE user_id = p_user_id AND status = 'completed';

  SELECT current_count INTO v_streak_days FROM streaks WHERE user_id = p_user_id AND type = 'workout_days';
  IF v_streak_days IS NULL THEN v_streak_days := 0; END IF;

  SELECT COALESCE(MAX(total_volume_kg), 0) INTO v_max_volume FROM workouts WHERE user_id = p_user_id AND status = 'completed';

  SELECT COUNT(*) INTO v_pr_count FROM personal_records WHERE user_id = p_user_id;

  SELECT COUNT(*) INTO v_friends_count FROM friends WHERE user_id = p_user_id AND status = 'accepted';

  -- Get first and last weight
  DECLARE v_first_weight DECIMAL;
  DECLARE v_last_weight DECIMAL;
  BEGIN
    SELECT weight_kg INTO v_first_weight FROM body_weight_logs WHERE user_id = p_user_id ORDER BY logged_at ASC LIMIT 1;
    SELECT weight_kg INTO v_last_weight FROM body_weight_logs WHERE user_id = p_user_id ORDER BY logged_at DESC LIMIT 1;
    IF v_first_weight IS NOT NULL AND v_last_weight IS NOT NULL THEN
      v_weight_change := v_last_weight - v_first_weight;
    END IF;
  END;

  -- Check each badge definition
  FOR v_badge_def IN SELECT * FROM badge_definitions LOOP
    -- Skip if already earned
    SELECT ARRAY_AGG(badge_key) INTO v_earned_badges FROM badges WHERE user_id = p_user_id;
    IF v_earned_badges IS NOT NULL AND v_badge_def.badge_key = ANY(v_earned_badges) THEN
      CONTINUE;
    END IF;

    DECLARE v_criteria JSONB := v_badge_def.criteria;
    DECLARE v_award BOOLEAN := FALSE;
    BEGIN
      -- Workout count badges
      IF v_criteria ? 'workouts_completed' THEN
        IF v_workout_count >= (v_criteria->>'workouts_completed')::INT THEN v_award := TRUE; END IF;
      END IF;

      -- Streak badges
      IF v_criteria ? 'streak_days' THEN
        IF v_streak_days >= (v_criteria->>'streak_days')::INT THEN v_award := TRUE; END IF;
      END IF;

      -- Volume badges
      IF v_criteria ? 'single_workout_volume_kg' THEN
        IF v_max_volume >= (v_criteria->>'single_workout_volume_kg')::DECIMAL THEN v_award := TRUE; END IF;
      END IF;

      -- Weight change badges
      IF v_criteria ? 'weight_lost_kg' AND v_weight_change IS NOT NULL THEN
        IF v_weight_change <= -(v_criteria->>'weight_lost_kg')::DECIMAL THEN v_award := TRUE; END IF;
      END IF;
      IF v_criteria ? 'weight_gained_kg' AND v_weight_change IS NOT NULL THEN
        IF v_weight_change >= (v_criteria->>'weight_gained_kg')::DECIMAL THEN v_award := TRUE; END IF;
      END IF;

      -- PR badges
      IF v_criteria ? 'prs_count' THEN
        IF v_pr_count >= (v_criteria->>'prs_count')::INT THEN v_award := TRUE; END IF;
      END IF;

      -- Specific exercise weight badges
      IF v_criteria ? 'exercise' AND v_criteria ? 'weight_kg' THEN
        DECLARE v_max_weight DECIMAL;
        BEGIN
          SELECT MAX(weight_kg) INTO v_max_weight
          FROM workout_sets ws
          JOIN workout_exercises we ON we.id = ws.workout_exercise_id
          JOIN workouts w ON w.id = we.workout_id
          JOIN exercises e ON e.id = we.exercise_id
          WHERE w.user_id = p_user_id AND w.status = 'completed'
            AND e.name = (v_criteria->>'exercise') AND ws.completed = TRUE;
          IF v_max_weight >= (v_criteria->>'weight_kg')::DECIMAL THEN v_award := TRUE; END IF;
        END;
      END IF;

      -- Friends badges
      IF v_criteria ? 'friends_count' THEN
        IF v_friends_count >= (v_criteria->>'friends_count')::INT THEN v_award := TRUE; END IF;
      END IF;

      -- Workout shared badges
      IF v_criteria ? 'workouts_shared' THEN
        DECLARE v_shared_count INT;
        BEGIN
          SELECT COUNT(*) INTO v_shared_count FROM activity_feed
          WHERE user_id = p_user_id AND type = 'workout_completed' AND metadata->>'shared' = 'true';
          IF v_shared_count >= (v_criteria->>'workouts_shared')::INT THEN v_award := TRUE; END IF;
        END;
      END IF;

      IF v_award THEN
        INSERT INTO badges (user_id, badge_key, name, name_en, name_nl, description, description_en, description_nl, category, rarity, icon, earned_at, metadata)
        VALUES (p_user_id, v_badge_def.badge_key, v_badge_def.name, v_badge_def.name_en, v_badge_def.name_nl,
                v_badge_def.description, v_badge_def.description_en, v_badge_def.description_nl,
                v_badge_def.category, v_badge_def.rarity, v_badge_def.icon, NOW(), v_badge_def.criteria);

        INSERT INTO activity_feed (user_id, type, title, description, metadata, is_public)
        VALUES (p_user_id, 'badge_earned',
          'Rozet Kazandın: ' || v_badge_def.name,
          v_badge_def.description,
          jsonb_build_object('badge_key', v_badge_def.badge_key, 'rarity', v_badge_def.rarity),
          TRUE);
      END IF;
    END;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- TRIGGERS FOR AUTOMATIC UPDATES
-- ============================================

-- Trigger: When workout is completed, check PRs, update streaks, award badges
CREATE OR REPLACE FUNCTION on_workout_completed()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM NEW.status OR OLD.status != 'completed') THEN
    -- Check and create PRs
    PERFORM check_and_create_prs(NEW.id);
    -- Update streaks
    PERFORM update_streaks(NEW.user_id);
    -- Award badges
    PERFORM check_and_award_badges(NEW.user_id);

    -- Create activity
    INSERT INTO activity_feed (user_id, type, title, description, metadata, is_public)
    VALUES (NEW.user_id, 'workout_completed',
      'Antrenman Tamamlandı: ' || NEW.name,
      'Süre: ' || ROUND(COALESCE(NEW.duration_seconds, 0) / 60.0) || ' dk · Hacim: ' || COALESCE(NEW.total_volume_kg, 0) || ' kg',
      jsonb_build_object('workout_id', NEW.id, 'duration_min', ROUND(COALESCE(NEW.duration_seconds, 0) / 60.0), 'volume_kg', COALESCE(NEW.total_volume_kg, 0)),
      FALSE);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_workout_completed
  AFTER UPDATE ON workouts
  FOR EACH ROW EXECUTE FUNCTION on_workout_completed();

-- Trigger: When body weight logged, check badges
CREATE OR REPLACE FUNCTION on_weight_logged()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM check_and_award_badges(NEW.user_id);

  INSERT INTO activity_feed (user_id, type, title, description, metadata, is_public)
  VALUES (NEW.user_id, 'weight_logged',
    'Vücut Ağırlığı Güncellendi',
    NEW.weight_kg || ' kg' || CASE WHEN NEW.body_fat_pct IS NOT NULL THEN ' · %' || NEW.body_fat_pct ELSE '' END,
    jsonb_build_object('weight_kg', NEW.weight_kg, 'body_fat_pct', NEW.body_fat_pct),
    FALSE);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_weight_logged
  AFTER INSERT ON body_weight_logs
  FOR EACH ROW EXECUTE FUNCTION on_weight_logged();

-- Trigger: When program created, create activity
CREATE OR REPLACE FUNCTION on_program_created()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO activity_feed (user_id, type, title, description, metadata, is_public)
  VALUES (NEW.user_id, 'program_started',
    'Yeni Program: ' || NEW.name,
    NEW.description,
    jsonb_build_object('program_id', NEW.id),
    FALSE);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_program_created
  AFTER INSERT ON programs
  FOR EACH ROW WHEN (NEW.is_template = FALSE)
  EXECUTE FUNCTION on_program_created();

-- ============================================
-- MATERIALIZED VIEWS FOR ANALYTICS
-- ============================================

-- Calculated 1RM View
CREATE VIEW calculated_1rm AS
SELECT
  w.user_id,
  we.exercise_id,
  e.name as exercise_name,
  w.completed_at::DATE as date,
  ws.weight_kg,
  ws.reps,
  calculate_1rm(ws.weight_kg, ws.reps, 'epley') as epley_1rm,
  calculate_1rm(ws.weight_kg, ws.reps, 'brzycki') as brzycki_1rm,
  calculate_1rm(ws.weight_kg, ws.reps, 'lombardi') as lombardi_1rm,
  calculate_1rm(ws.weight_kg, ws.reps, 'mayhew') as mayhew_1rm,
  calculate_1rm(ws.weight_kg, ws.reps, 'wendler') as wendler_1rm,
  ROUND((
    calculate_1rm(ws.weight_kg, ws.reps, 'epley') +
    calculate_1rm(ws.weight_kg, ws.reps, 'brzycki') +
    calculate_1rm(ws.weight_kg, ws.reps, 'lombardi') +
    calculate_1rm(ws.weight_kg, ws.reps, 'mayhew') +
    calculate_1rm(ws.weight_kg, ws.reps, 'wendler')
  ) / 5, 1) as average_1rm
FROM workout_sets ws
JOIN workout_exercises we ON we.id = ws.workout_exercise_id
JOIN workouts w ON w.id = we.workout_id
JOIN exercises e ON e.id = we.exercise_id
WHERE ws.completed = TRUE
  AND ws.weight_kg IS NOT NULL
  AND ws.reps IS NOT NULL
  AND w.status = 'completed';

-- Weekly Stats View
CREATE VIEW weekly_stats AS
SELECT
  w.user_id,
  DATE_TRUNC('week', w.completed_at)::DATE as week_start,
  COUNT(DISTINCT w.id) as workouts,
  SUM(w.total_volume_kg) as total_volume_kg,
  SUM(w.total_sets) as total_sets,
  SUM(COALESCE(w.duration_seconds, 0)) / 60 as total_duration_min
FROM workouts w
WHERE w.status = 'completed'
GROUP BY w.user_id, DATE_TRUNC('week', w.completed_at);

-- Muscle Group Volume View
CREATE VIEW muscle_group_volume AS
SELECT
  w.user_id,
  e.primary_muscle_group as muscle_group,
  DATE_TRUNC('week', w.completed_at)::DATE as week_start,
  COUNT(ws.id) as sets,
  SUM(ws.weight_kg * ws.reps) as volume_kg
FROM workout_sets ws
JOIN workout_exercises we ON we.id = ws.workout_exercise_id
JOIN workouts w ON w.id = we.workout_id
JOIN exercises e ON e.id = we.exercise_id
WHERE ws.completed = TRUE
  AND ws.weight_kg IS NOT NULL
  AND ws.reps IS NOT NULL
  AND w.status = 'completed'
GROUP BY w.user_id, e.primary_muscle_group, DATE_TRUNC('week', w.completed_at);