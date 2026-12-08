-- ============================================
-- MIGRATION 013: updated_at-kolom voor lichaamstabellen
-- In 002 kregen deze tabellen een trigger die updated_at invult bij elke UPDATE,
-- maar de kolom zelf bestond niet. Daardoor faalde elke wijziging
-- (bv. je gewicht van vandaag aanpassen). De app werkt hier nu omheen,
-- maar met deze migratie werken updates ook gewoon in de database.
-- Uitvoeren in Supabase: SQL Editor -> plakken -> Run.
-- ============================================

ALTER TABLE body_weight_logs  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE body_measurements ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE progress_photos   ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Eigen persoonlijke records mogen gewist worden (nodig voor "Trainingsgeschiedenis wissen")
CREATE POLICY "personal_records_delete_own" ON personal_records
  FOR DELETE USING (auth.uid() = user_id);
