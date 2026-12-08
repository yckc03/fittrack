-- ============================================
-- MIGRATION 014: beveiliging + opslag voor foto's
-- (op 8 dec 2026 toegepast op het Supabase-project via de connector)
-- ============================================

-- 1) Gewone gebruikers kunnen hun eigen rol/status/rechten niet meer aanpassen
CREATE OR REPLACE FUNCTION public.protect_profile_privileged()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE caller_role user_role;
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.role := 'user';
    NEW.permissions := '{}'::jsonb;
    RETURN NEW;
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.permissions IS DISTINCT FROM OLD.permissions
     OR NEW.invited_by IS DISTINCT FROM OLD.invited_by THEN
    SELECT role INTO caller_role FROM profiles WHERE id = auth.uid();
    IF caller_role IS DISTINCT FROM 'owner' THEN
      RAISE EXCEPTION 'Not allowed to change role, status or permissions';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_profile_privileged
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged();

-- 2) Functies met p_user_id volgen nu RLS (enkel eigen gegevens)
ALTER FUNCTION public.get_monthly_photo_comparison(uuid, integer) SECURITY INVOKER;
ALTER FUNCTION public.create_checkin_period(uuid) SECURITY INVOKER;
ALTER FUNCTION public.should_send_checkin_reminder(uuid) SECURITY INVOKER;

-- 3) invite_user: uitnodiger = ingelogde gebruiker; log_admin_action: enkel staff;
--    has_permission: enkel voor jezelf of als beheerder.
--    (functies aangepast met replace() op hun definitie, zie connector-migratie
--     'secure_admin_functions')

-- 4) Geen uitvoerrechten meer voor niet-ingelogden
REVOKE EXECUTE ON FUNCTION public.change_user_role(uuid, user_role, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.update_user_status(uuid, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.invite_user(text, user_role, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.log_admin_action(text, uuid, user_role, jsonb, jsonb, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_permission(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.create_checkin_period(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_monthly_photo_comparison(uuid, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.should_send_checkin_reminder(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 5) Opslag: voortgangsfoto's PRIVÉ (map per gebruiker), profielfoto's publiek
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('progress-photos', 'progress-photos', false, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/heic']),
       ('avatars', 'avatars', true, 2097152, ARRAY['image/jpeg','image/png','image/webp','image/heic'])
ON CONFLICT (id) DO NOTHING;
CREATE POLICY "progress_photos_own_select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'progress-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "progress_photos_own_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'progress-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "progress_photos_own_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'progress-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars_own_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars_own_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars_own_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
