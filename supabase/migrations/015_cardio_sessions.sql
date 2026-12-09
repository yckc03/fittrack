-- Cardio-sessies (loopband, hometrainer, ...) met geschatte verbranding
CREATE TABLE IF NOT EXISTS public.cardio_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity text NOT NULL CHECK (activity IN ('treadmill','outdoor','bike','elliptical','rower','stairs')),
  started_at timestamptz NOT NULL DEFAULT now(),
  duration_sec integer NOT NULL CHECK (duration_sec > 0 AND duration_sec <= 6 * 3600),
  kcal numeric(7,1) NOT NULL CHECK (kcal >= 0 AND kcal <= 10000),
  distance_km numeric(6,2) CHECK (distance_km IS NULL OR (distance_km >= 0 AND distance_km <= 300)),
  weight_kg numeric(5,1) NOT NULL CHECK (weight_kg BETWEEN 20 AND 400),
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cardio_sessions_user_date ON public.cardio_sessions (user_id, started_at DESC);
ALTER TABLE public.cardio_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY cardio_select_own ON public.cardio_sessions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY cardio_insert_own ON public.cardio_sessions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY cardio_delete_own ON public.cardio_sessions FOR DELETE TO authenticated USING (user_id = auth.uid());
REVOKE ALL ON public.cardio_sessions FROM anon;
