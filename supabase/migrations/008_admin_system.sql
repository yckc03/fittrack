-- ============================================
-- MIGRATION 008: ADMIN SYSTEM & ROLE MANAGEMENT
-- Users, roles, permissions, audit logs
-- ============================================

-- User roles enum
CREATE TYPE user_role AS ENUM ('owner', 'admin', 'coach', 'user');

-- Add role to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role user_role DEFAULT 'user';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'blocked', 'pending'));
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS invited_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS invited_at TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS activated_at TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '{}';

-- Index for role-based queries
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_status ON profiles(status);
CREATE INDEX idx_profiles_last_active ON profiles(last_active_at DESC);

-- Coach-Client relationships
CREATE TABLE coach_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  assigned_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT TRUE,
  permissions JSONB DEFAULT '{"view_workouts": true, "view_progress": true, "view_body_stats": false, "view_photos": false, "assign_programs": true}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(coach_id, client_id)
);

CREATE INDEX idx_coach_clients_coach ON coach_clients(coach_id);
CREATE INDEX idx_coach_clients_client ON coach_clients(client_id);

-- Role permissions configuration (what each role can do)
CREATE TABLE role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role user_role NOT NULL UNIQUE,
  permissions JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Default permissions for each role
INSERT INTO role_permissions (role, permissions, description) VALUES
('owner', '{
  "manage_users": true,
  "manage_roles": true,
  "invite_users": true,
  "activate_users": true,
  "deactivate_users": true,
  "block_users": true,
  "delete_users": false,
  "view_all_workouts": true,
  "view_all_progress": true,
  "view_all_body_stats": true,
  "view_all_photos": true,
  "assign_programs_to_anyone": true,
  "manage_global_settings": true,
  "view_audit_logs": true,
  "manage_coaches": true,
  "view_database_stats": true,
  "view_storage_usage": true
}', 'Full system access - only one owner per system'),
('admin', '{
  "manage_users": true,
  "manage_roles": false,
  "invite_users": true,
  "activate_users": true,
  "deactivate_users": true,
  "block_users": true,
  "delete_users": false,
  "view_all_workouts": true,
  "view_all_progress": true,
  "view_all_body_stats": true,
  "view_all_photos": false,
  "assign_programs_to_anyone": true,
  "manage_global_settings": false,
  "view_audit_logs": true,
  "manage_coaches": true,
  "view_database_stats": true,
  "view_storage_usage": true
}', 'Administrative access without owner privileges'),
('coach', '{
  "manage_users": false,
  "manage_roles": false,
  "invite_users": false,
  "activate_users": false,
  "deactivate_users": false,
  "block_users": false,
  "delete_users": false,
  "view_assigned_workouts": true,
  "view_assigned_progress": true,
  "view_assigned_body_stats": false,
  "view_assigned_photos": false,
  "assign_programs_to_assigned": true,
  "manage_global_settings": false,
  "view_audit_logs": false,
  "manage_coaches": false,
  "view_database_stats": false,
  "view_storage_usage": false
}', 'Coach access to assigned clients only'),
('user', '{
  "manage_users": false,
  "manage_roles": false,
  "invite_users": false,
  "activate_users": false,
  "deactivate_users": false,
  "block_users": false,
  "delete_users": false,
  "view_own_workouts": true,
  "view_own_progress": true,
  "view_own_body_stats": true,
  "view_own_photos": true,
  "manage_own_profile": true
}', 'Standard user access');

-- Audit log for all administrative actions
CREATE TABLE admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  actor_role user_role NOT NULL,
  action TEXT NOT NULL,
  target_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  target_role user_role,
  old_value JSONB,
  new_value JSONB,
  metadata JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_admin_audit_log_actor ON admin_audit_log(actor_id);
CREATE INDEX idx_admin_audit_log_target ON admin_audit_log(target_id);
CREATE INDEX idx_admin_audit_log_action ON admin_audit_log(action);
CREATE INDEX idx_admin_audit_log_created ON admin_audit_log(created_at DESC);

-- User consent for data sharing with admins/coaches
CREATE TABLE user_consent (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  -- What the user allows admins/owner to see
  allow_admin_view_workouts BOOLEAN DEFAULT FALSE,
  allow_admin_view_progress BOOLEAN DEFAULT FALSE,
  allow_admin_view_body_stats BOOLEAN DEFAULT FALSE,
  allow_admin_view_photos BOOLEAN DEFAULT FALSE,
  -- What the user allows their coach to see
  allow_coach_view_workouts BOOLEAN DEFAULT TRUE,
  allow_coach_view_progress BOOLEAN DEFAULT TRUE,
  allow_coach_view_body_stats BOOLEAN DEFAULT FALSE,
  allow_coach_view_photos BOOLEAN DEFAULT FALSE,
  -- Program assignment consent
  allow_program_assignment BOOLEAN DEFAULT TRUE,
  -- Communication preferences
  allow_admin_messages BOOLEAN DEFAULT TRUE,
  allow_coach_messages BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_consent_user ON user_consent(user_id);

-- Invitation tokens for user registration
CREATE TABLE user_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  role user_role DEFAULT 'user',
  invited_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_invitations_email ON user_invitations(email);
CREATE INDEX idx_user_invitations_token ON user_invitations(token);
CREATE INDEX idx_user_invitations_invited_by ON user_invitations(invited_by);

-- RLS Policies for new tables

-- Coach-clients
ALTER TABLE coach_clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "coach_clients_select_coach" ON coach_clients
  FOR SELECT USING (
    auth.uid() = coach_id OR
    auth.uid() = client_id OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin'))
  );

CREATE POLICY "coach_clients_insert_owner_admin" ON coach_clients
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin'))
  );

CREATE POLICY "coach_clients_update_owner_admin" ON coach_clients
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin'))
  );

CREATE POLICY "coach_clients_delete_owner_admin" ON coach_clients
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin'))
  );

-- Role permissions (readable by all authenticated users for permission checks)
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "role_permissions_select_all" ON role_permissions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "role_permissions_manage_owner" ON role_permissions
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'owner')
  );

-- Admin audit log
ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_audit_log_select_owner_admin" ON admin_audit_log
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin'))
  );

CREATE POLICY "admin_audit_log_insert_system" ON admin_audit_log
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin', 'coach'))
  );

-- User consent
ALTER TABLE user_consent ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_consent_select_own" ON user_consent
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "user_consent_select_admin_owner" ON user_consent
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin'))
  );

CREATE POLICY "user_consent_select_coach" ON user_consent
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM coach_clients cc
      WHERE cc.coach_id = auth.uid() AND cc.client_id = user_consent.user_id AND cc.is_active = TRUE
    )
  );

CREATE POLICY "user_consent_upsert_own" ON user_consent
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_consent_update_own" ON user_consent
  FOR UPDATE USING (auth.uid() = user_id);

-- User invitations
ALTER TABLE user_invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_invitations_select_invited_by" ON user_invitations
  FOR SELECT USING (
    auth.uid() = invited_by OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin'))
  );

CREATE POLICY "user_invitations_insert_owner_admin" ON user_invitations
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('owner', 'admin'))
  );

-- Updated at triggers
CREATE TRIGGER update_coach_clients_updated_at BEFORE UPDATE ON coach_clients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_role_permissions_updated_at BEFORE UPDATE ON role_permissions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_consent_updated_at BEFORE UPDATE ON user_consent FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to log admin actions
CREATE OR REPLACE FUNCTION log_admin_action(
  p_action TEXT,
  p_target_id UUID DEFAULT NULL,
  p_target_role user_role DEFAULT NULL,
  p_old_value JSONB DEFAULT NULL,
  p_new_value JSONB DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'
) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_actor_role user_role;
BEGIN
  -- Get actor's role
  SELECT role INTO v_actor_role FROM profiles WHERE id = v_actor_id;

  IF v_actor_role IS NULL THEN
    v_actor_role := 'user';
  END IF;

  INSERT INTO admin_audit_log (
    actor_id,
    actor_role,
    action,
    target_id,
    target_role,
    old_value,
    new_value,
    metadata
  ) VALUES (
    v_actor_id,
    v_actor_role,
    p_action,
    p_target_id,
    p_target_role,
    p_old_value,
    p_new_value,
    p_metadata
  );
END;
$$;

-- Function to check if user has permission
CREATE OR REPLACE FUNCTION has_permission(p_user_id UUID, p_permission TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_role user_role;
  v_permissions JSONB;
  v_custom_permissions JSONB;
BEGIN
  -- Get user's role
  SELECT role INTO v_role FROM profiles WHERE id = p_user_id;
  IF v_role IS NULL THEN RETURN FALSE; END IF;

  -- Get role permissions
  SELECT permissions INTO v_permissions FROM role_permissions WHERE role = v_role;
  IF v_permissions IS NULL THEN RETURN FALSE; END IF;

  -- Check role permission
  IF v_permissions->>p_permission = 'true' THEN RETURN TRUE; END IF;

  -- Check custom user permissions
  SELECT permissions INTO v_custom_permissions FROM profiles WHERE id = p_user_id;
  IF v_custom_permissions IS NOT NULL AND v_custom_permissions->>p_permission = 'true' THEN
    RETURN TRUE;
  END IF;

  RETURN FALSE;
END;
$$;

-- Function to change user role (with owner protection)
CREATE OR REPLACE FUNCTION change_user_role(
  p_target_user_id UUID,
  p_new_role user_role,
  p_reason TEXT DEFAULT NULL
) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_actor_role user_role;
  v_target_role user_role;
  v_target_email TEXT;
  v_is_owner BOOLEAN;
BEGIN
  -- Get actor role
  SELECT role INTO v_actor_role FROM profiles WHERE id = v_actor_id;
  IF v_actor_role IS NULL THEN
    RAISE EXCEPTION 'Actor not found';
  END IF;

  -- Only owner can change roles
  IF v_actor_role != 'owner' THEN
    RAISE EXCEPTION 'Only owners can change user roles';
  END IF;

  -- Get target user info
  SELECT role, email INTO v_target_role, v_target_email FROM profiles WHERE id = p_target_user_id;
  IF v_target_role IS NULL THEN
    RAISE EXCEPTION 'Target user not found';
  END IF;

  -- Protect owner from being demoted
  IF v_target_role = 'owner' AND p_new_role != 'owner' THEN
    RAISE EXCEPTION 'Cannot demote the system owner';
  END IF;

  -- Prevent self-demotion from owner
  IF v_actor_id = p_target_user_id AND v_actor_role = 'owner' AND p_new_role != 'owner' THEN
    RAISE EXCEPTION 'You cannot demote yourself from owner';
  END IF;

  -- Prevent assigning owner role to others (only one owner)
  IF p_new_role = 'owner' AND v_target_role != 'owner' THEN
    RAISE EXCEPTION 'There can only be one owner';
  END IF;

  -- Log the change
  PERFORM log_admin_action(
    'role_change',
    p_target_user_id,
    p_new_role,
    jsonb_build_object('role', v_target_role),
    jsonb_build_object('role', p_new_role, 'reason', p_reason)
  );

  -- Update role
  UPDATE profiles SET role = p_new_role, updated_at = NOW() WHERE id = p_target_user_id;

  RETURN TRUE;
END;
$$;

-- Function to invite user
CREATE OR REPLACE FUNCTION invite_user(
  p_email TEXT,
  p_role user_role DEFAULT 'user',
  p_invited_by UUID DEFAULT auth.uid()
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_actor_role user_role;
  v_token TEXT;
  v_invitation_id UUID;
BEGIN
  -- Check permissions
  SELECT role INTO v_actor_role FROM profiles WHERE id = p_invited_by;
  IF v_actor_role NOT IN ('owner', 'admin') THEN
    RAISE EXCEPTION 'Insufficient permissions to invite users';
  END IF;

  -- Only owner can invite admins
  IF p_role = 'admin' AND v_actor_role != 'owner' THEN
    RAISE EXCEPTION 'Only owners can invite admins';
  END IF;

  -- Cannot invite owner role
  IF p_role = 'owner' THEN
    RAISE EXCEPTION 'Cannot invite owner role';
  END IF;

  -- Generate secure token
  v_token := encode(gen_random_bytes(32), 'hex');

  -- Create invitation (expires in 7 days)
  INSERT INTO user_invitations (email, role, invited_by, token, expires_at)
  VALUES (p_email, p_role, p_invited_by, v_token, NOW() + INTERVAL '7 days')
  RETURNING id INTO v_invitation_id;

  -- Log
  PERFORM log_admin_action(
    'user_invited',
    NULL,
    p_role,
    NULL,
    jsonb_build_object('email', p_email, 'role', p_role, 'invitation_id', v_invitation_id)
  );

  RETURN v_invitation_id;
END;
$$;

-- Function to activate/deactivate/block user
CREATE OR REPLACE FUNCTION update_user_status(
  p_target_user_id UUID,
  p_new_status TEXT,
  p_reason TEXT DEFAULT NULL
) RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_actor_role user_role;
  v_target_status TEXT;
  v_target_role user_role;
BEGIN
  -- Get actor role
  SELECT role INTO v_actor_role FROM profiles WHERE id = v_actor_id;
  IF v_actor_role NOT IN ('owner', 'admin') THEN
    RAISE EXCEPTION 'Insufficient permissions';
  END IF;

  -- Get target user
  SELECT status, role INTO v_target_status, v_target_role FROM profiles WHERE id = p_target_user_id;
  IF v_target_status IS NULL THEN
    RAISE EXCEPTION 'Target user not found';
  END IF;

  -- Protect owner
  IF v_target_role = 'owner' THEN
    RAISE EXCEPTION 'Cannot change owner status';
  END IF;

  -- Admins cannot change other admin/owner status
  IF v_actor_role = 'admin' AND v_target_role IN ('owner', 'admin') THEN
    RAISE EXCEPTION 'Admins cannot modify other admins or owners';
  END IF;

  -- Prevent self-deactivation/blocking
  IF v_actor_id = p_target_user_id AND p_new_status IN ('inactive', 'blocked') THEN
    RAISE EXCEPTION 'You cannot deactivate or block yourself';
  END IF;

  -- Validate status
  IF p_new_status NOT IN ('active', 'inactive', 'blocked', 'pending') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  -- Log
  PERFORM log_admin_action(
    'status_change',
    p_target_user_id,
    v_target_role,
    jsonb_build_object('status', v_target_status),
    jsonb_build_object('status', p_new_status, 'reason', p_reason)
  );

  -- Update
  UPDATE profiles SET
    status = p_new_status,
    updated_at = NOW(),
    activated_at = CASE WHEN p_new_status = 'active' AND v_target_status != 'active' THEN NOW() ELSE activated_at END
  WHERE id = p_target_user_id;

  RETURN TRUE;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION log_admin_action(TEXT, UUID, user_role, JSONB, JSONB, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION has_permission(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION change_user_role(UUID, user_role, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION invite_user(TEXT, user_role, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_user_status(UUID, TEXT, TEXT) TO authenticated;