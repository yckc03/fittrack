-- ============================================
-- MIGRATION 007: PROGRESS PHOTO CHECK-INS
-- Monthly reminders, photo compression, timeline
-- ============================================

-- Progress photo check-in settings (per user)
CREATE TABLE progress_checkin_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  enabled BOOLEAN DEFAULT TRUE,
  frequency_days INTEGER DEFAULT 30,
  reminder_time TIME DEFAULT '09:00',
  last_reminder_sent TIMESTAMPTZ,
  next_reminder_date DATE GENERATED ALWAYS AS (
    CASE
      WHEN last_reminder_sent IS NULL THEN CURRENT_DATE + frequency_days
      ELSE (last_reminder_sent AT TIME ZONE 'UTC')::DATE + frequency_days
    END
  ) STORED,
  photo_types TEXT[] DEFAULT ARRAY['front', 'side_left', 'side_right', 'back'],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Progress photo check-in log (tracks when reminders were sent/check-ins completed)
CREATE TABLE progress_checkin_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  checkin_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reminder_sent BOOLEAN DEFAULT FALSE,
  reminder_sent_at TIMESTAMPTZ,
  completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  photos_taken INTEGER DEFAULT 0,
  weight_kg DECIMAL(5,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_progress_checkin_log_user_id ON progress_checkin_log(user_id);
CREATE INDEX idx_progress_checkin_log_checkin_date ON progress_checkin_log(checkin_date DESC);
CREATE UNIQUE INDEX idx_progress_checkin_log_user_date ON progress_checkin_log(user_id, checkin_date);

-- Enhanced progress_photos: add checkin_id for linking to monthly check-in
ALTER TABLE progress_photos ADD COLUMN IF NOT EXISTS checkin_id UUID REFERENCES progress_checkin_log(id) ON DELETE SET NULL;
ALTER TABLE progress_photos ADD COLUMN IF NOT EXISTS file_size_bytes INTEGER;
ALTER TABLE progress_photos ADD COLUMN IF NOT EXISTS original_width INTEGER;
ALTER TABLE progress_photos ADD COLUMN IF NOT EXISTS original_height INTEGER;
ALTER TABLE progress_photos ADD COLUMN IF NOT EXISTS compressed BOOLEAN DEFAULT FALSE;

-- Index for checkin photos
CREATE INDEX idx_progress_photos_checkin_id ON progress_photos(checkin_id);

-- RLS Policies for progress_checkin_settings
ALTER TABLE progress_checkin_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "progress_checkin_settings_select_own" ON progress_checkin_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "progress_checkin_settings_upsert_own" ON progress_checkin_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "progress_checkin_settings_update_own" ON progress_checkin_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for progress_checkin_log
ALTER TABLE progress_checkin_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "progress_checkin_log_select_own" ON progress_checkin_log
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "progress_checkin_log_insert_own" ON progress_checkin_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "progress_checkin_log_update_own" ON progress_checkin_log
  FOR UPDATE USING (auth.uid() = user_id);

-- Updated at trigger for checkin settings
CREATE TRIGGER update_progress_checkin_settings_updated_at BEFORE UPDATE ON progress_checkin_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to get monthly photo comparison data
CREATE OR REPLACE FUNCTION get_monthly_photo_comparison(p_user_id UUID, p_months_back INTEGER DEFAULT 12)
RETURNS TABLE (
  checkin_date DATE,
  front_photo TEXT,
  back_photo TEXT,
  side_left_photo TEXT,
  side_right_photo TEXT,
  weight_kg DECIMAL(5,2),
  body_fat_pct DECIMAL(4,1),
  chest_cm DECIMAL(5,1),
  waist_cm DECIMAL(5,1),
  hips_cm DECIMAL(5,1)
) LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  WITH checkins AS (
    SELECT
      pcl.checkin_date,
      pcl.weight_kg,
      -- Get photos for this check-in
      MAX(CASE WHEN pp.type = 'front' THEN pp.photo_url END) AS front_photo,
      MAX(CASE WHEN pp.type = 'back' THEN pp.photo_url END) AS back_photo,
      MAX(CASE WHEN pp.type = 'side_left' THEN pp.photo_url END) AS side_left_photo,
      MAX(CASE WHEN pp.type = 'side_right' THEN pp.photo_url END) AS side_right_photo
    FROM progress_checkin_log pcl
    LEFT JOIN progress_photos pp ON pp.checkin_id = pcl.id
    WHERE pcl.user_id = p_user_id
      AND pcl.checkin_date >= CURRENT_DATE - (p_months_back || ' months')::INTERVAL
      AND pcl.completed = TRUE
    GROUP BY pcl.checkin_date, pcl.weight_kg
  ),
  measurements AS (
    SELECT
      bm.logged_at::DATE AS checkin_date,
      bm.body_fat_pct,
      bm.chest_cm,
      bm.waist_cm,
      bm.hips_cm,
      ROW_NUMBER() OVER (PARTITION BY bm.logged_at::DATE ORDER BY bm.created_at DESC) as rn
    FROM body_measurements bm
    WHERE bm.user_id = p_user_id
      AND bm.logged_at >= CURRENT_DATE - (p_months_back || ' months')::INTERVAL
  )
  SELECT
    c.checkin_date,
    c.front_photo,
    c.back_photo,
    c.side_left_photo,
    c.side_right_photo,
    c.weight_kg,
    m.body_fat_pct,
    m.chest_cm,
    m.waist_cm,
    m.hips_cm
  FROM checkins c
  LEFT JOIN (
    SELECT * FROM measurements WHERE rn = 1
  ) m ON m.checkin_date = c.checkin_date
  ORDER BY c.checkin_date DESC;
END;
$$;

-- Function to check if reminder should be sent
CREATE OR REPLACE FUNCTION should_send_checkin_reminder(p_user_id UUID)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_settings RECORD;
  v_last_checkin RECORD;
BEGIN
  -- Get user settings
  SELECT * INTO v_settings FROM progress_checkin_settings WHERE user_id = p_user_id;

  IF NOT FOUND OR v_settings.enabled = FALSE THEN
    RETURN FALSE;
  END IF;

  -- Check if there's a recent check-in
  SELECT * INTO v_last_checkin
  FROM progress_checkin_log
  WHERE user_id = p_user_id
    AND completed = TRUE
  ORDER BY checkin_date DESC
  LIMIT 1;

  IF FOUND THEN
    -- Check if enough days have passed since last completed check-in
    RETURN (CURRENT_DATE - v_last_checkin.checkin_date) >= v_settings.frequency_days;
  ELSE
    -- No check-ins yet, send reminder if never sent or 30 days ago
    IF v_settings.last_reminder_sent IS NULL THEN
      RETURN TRUE;
    END IF;
    RETURN (CURRENT_DATE - v_settings.last_reminder_sent::DATE) >= v_settings.frequency_days;
  END IF;
END;
$$;

-- Function to create a new check-in period
CREATE OR REPLACE FUNCTION create_checkin_period(p_user_id UUID)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_checkin_id UUID;
BEGIN
  INSERT INTO progress_checkin_log (user_id, checkin_date)
  VALUES (p_user_id, CURRENT_DATE)
  RETURNING id INTO v_checkin_id;

  -- Update settings last_reminder_sent
  UPDATE progress_checkin_settings
  SET last_reminder_sent = NOW()
  WHERE user_id = p_user_id;

  RETURN v_checkin_id;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_monthly_photo_comparison(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION should_send_checkin_reminder(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION create_checkin_period(UUID) TO authenticated;