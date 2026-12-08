-- ============================================
-- MIGRATION 002: BODY TRACKING
-- Weight logs, measurements, progress photos
-- ============================================

-- Body weight logs
CREATE TABLE body_weight_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  weight_kg DECIMAL(5,2) NOT NULL,
  body_fat_pct DECIMAL(4,1),
  muscle_mass_kg DECIMAL(5,2),
  note TEXT,
  logged_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_body_weight_logs_user_id ON body_weight_logs(user_id);
CREATE INDEX idx_body_weight_logs_logged_at ON body_weight_logs(logged_at DESC);
CREATE UNIQUE INDEX idx_body_weight_logs_user_date ON body_weight_logs(user_id, logged_at);

-- Body measurements
CREATE TABLE body_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  chest_cm DECIMAL(5,1),
  waist_cm DECIMAL(5,1),
  hips_cm DECIMAL(5,1),
  left_arm_cm DECIMAL(5,1),
  right_arm_cm DECIMAL(5,1),
  left_thigh_cm DECIMAL(5,1),
  right_thigh_cm DECIMAL(5,1),
  left_calf_cm DECIMAL(5,1),
  right_calf_cm DECIMAL(5,1),
  neck_cm DECIMAL(5,1),
  logged_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_body_measurements_user_id ON body_measurements(user_id);
CREATE INDEX idx_body_measurements_logged_at ON body_measurements(logged_at DESC);
CREATE UNIQUE INDEX idx_body_measurements_user_date ON body_measurements(user_id, logged_at);

-- Progress photos
CREATE TABLE progress_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('front', 'back', 'side_left', 'side_right')),
  weight_kg DECIMAL(5,2),
  note TEXT,
  is_private BOOLEAN DEFAULT TRUE,
  taken_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_progress_photos_user_id ON progress_photos(user_id);
CREATE INDEX idx_progress_photos_taken_at ON progress_photos(taken_at DESC);

-- Updated at triggers
CREATE TRIGGER update_body_weight_logs_updated_at BEFORE UPDATE ON body_weight_logs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_body_measurements_updated_at BEFORE UPDATE ON body_measurements FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_progress_photos_updated_at BEFORE UPDATE ON progress_photos FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();