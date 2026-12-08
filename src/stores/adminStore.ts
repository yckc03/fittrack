// ============================================
// ADMIN STORE (Zustand)
// User management, roles, audit logs
// ============================================

import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type {
  UserProfile,
  UserRole,
  UserStatus,
  CoachClient,
  RolePermissions,
  AdminAuditLog,
  UserConsent,
  UserInvitation,
  UserManagementFilters,
} from '../types';
import { useAuthStore } from './authStore';

interface AdminState {
  // Users
  users: UserProfile[];
  usersLoading: boolean;
  usersError: string | null;
  usersTotalCount: number;
  usersCurrentPage: number;
  usersPageSize: number;

  // Filters
  filters: UserManagementFilters;

  // Coach-Clients
  coachClients: CoachClient[];
  coachClientsLoading: boolean;

  // Role permissions
  rolePermissions: RolePermissions[];

  // Audit logs
  auditLogs: AdminAuditLog[];
  auditLogsLoading: boolean;
  auditLogsTotalCount: number;

  // Consent
  userConsents: Map<string, UserConsent>;

  // Invitations
  invitations: UserInvitation[];
  invitationsLoading: boolean;

  // Actions - Users
  fetchUsers: (filters?: Partial<UserManagementFilters>) => Promise<void>;
  fetchUserById: (userId: string) => Promise<UserProfile | null>;
  updateUserRole: (userId: string, newRole: UserRole, reason?: string) => Promise<void>;
  updateUserStatus: (userId: string, newStatus: UserStatus, reason?: string) => Promise<void>;
  updateUserPermissions: (userId: string, permissions: Record<string, boolean>) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;
  setFilters: (filters: Partial<UserManagementFilters>) => void;
  resetFilters: () => void;

  // Actions - Coach-Clients
  fetchCoachClients: (coachId?: string) => Promise<void>;
  assignCoach: (coachId: string, clientId: string, permissions?: Partial<CoachClient['permissions']>) => Promise<void>;
  unassignCoach: (coachId: string, clientId: string) => Promise<void>;
  updateCoachClientPermissions: (coachId: string, clientId: string, permissions: Partial<CoachClient['permissions']>) => Promise<void>;

  // Actions - Role Permissions
  fetchRolePermissions: () => Promise<void>;
  updateRolePermissions: (role: UserRole, permissions: Record<string, boolean>) => Promise<void>;

  // Actions - Audit Logs
  fetchAuditLogs: (page?: number, pageSize?: number, action?: string) => Promise<void>;

  // Actions - Consent
  fetchUserConsent: (userId: string) => Promise<UserConsent | null>;
  updateUserConsent: (userId: string, consent: Partial<UserConsent>) => Promise<void>;

  // Actions - Invitations
  fetchInvitations: () => Promise<void>;
  inviteUser: (email: string, role: UserRole) => Promise<UserInvitation>;
  resendInvitation: (invitationId: string) => Promise<void>;
  cancelInvitation: (invitationId: string) => Promise<void>;

  // Helpers
  getCurrentUserRole: () => UserRole | null;
  isOwner: () => boolean;
  isAdmin: () => boolean;
  canManageRoles: () => boolean;
  canManageUsers: () => boolean;
  getRoleColor: (role: UserRole) => string;
  getStatusColor: (status: UserStatus) => string;
}

const defaultFilters: UserManagementFilters = {
  search: '',
  role: 'all',
  status: 'all',
  sortBy: 'created_at',
  sortOrder: 'desc',
  page: 1,
  pageSize: 20,
};

export const useAdminStore = create<AdminState>((set, get) => ({
  users: [],
  usersLoading: false,
  usersError: null,
  usersTotalCount: 0,
  usersCurrentPage: 1,
  usersPageSize: 20,
  filters: defaultFilters,
  coachClients: [],
  coachClientsLoading: false,
  rolePermissions: [],
  auditLogs: [],
  auditLogsLoading: false,
  auditLogsTotalCount: 0,
  userConsents: new Map(),
  invitations: [],
  invitationsLoading: false,

  // ============ USERS ============
  fetchUsers: async (filters) => {
    set({ usersLoading: true, usersError: null });
    try {
      const currentFilters = { ...get().filters, ...filters };
      set({ filters: currentFilters });

      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      // Check permissions
      const { data: hasPermission } = await supabase.rpc('has_permission', {
        p_user_id: user.id,
        p_permission: 'manage_users',
      });

      if (!hasPermission) throw new Error('Insufficient permissions');

      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' })
        .order(currentFilters.sortBy!, { ascending: currentFilters.sortOrder === 'asc' });

      // Apply filters
      if (currentFilters.search) {
        query = query.or(`full_name.ilike.%${currentFilters.search}%,email.ilike.%${currentFilters.search}%`);
      }
      if (currentFilters.role && currentFilters.role !== 'all') {
        query = query.eq('role', currentFilters.role);
      }
      if (currentFilters.status && currentFilters.status !== 'all') {
        query = query.eq('status', currentFilters.status);
      }

      // Pagination
      const page = currentFilters.page || 1;
      const pageSize = currentFilters.pageSize || 20;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;

      set({
        users: data || [],
        usersTotalCount: count || 0,
        usersCurrentPage: page,
        usersPageSize: pageSize,
      });
    } catch (error) {
      set({ usersError: (error as Error).message });
    } finally {
      set({ usersLoading: false });
    }
  },

  fetchUserById: async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Failed to fetch user:', error);
      return null;
    }
  },

  updateUserRole: async (userId, newRole, reason) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    // Optimistic update
    set((state) => ({
      users: state.users.map((u) =>
        u.id === userId ? { ...u, role: newRole, updated_at: new Date().toISOString() } : u
      ),
    }));

    try {
      const { error } = await supabase.rpc('change_user_role', {
        p_target_user_id: userId,
        p_new_role: newRole,
        p_reason: reason,
      });
      if (error) throw error;

      // Refresh users list
      await get().fetchUsers();
    } catch (error) {
      // Revert on error
      await get().fetchUsers();
      throw error;
    }
  },

  updateUserStatus: async (userId, newStatus, reason) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    // Optimistic update
    set((state) => ({
      users: state.users.map((u) =>
        u.id === userId ? { ...u, status: newStatus, updated_at: new Date().toISOString() } : u
      ),
    }));

    try {
      const { error } = await supabase.rpc('update_user_status', {
        p_target_user_id: userId,
        p_new_status: newStatus,
        p_reason: reason,
      });
      if (error) throw error;

      await get().fetchUsers();
    } catch (error) {
      await get().fetchUsers();
      throw error;
    }
  },

  updateUserPermissions: async (userId, permissions) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ permissions, updated_at: new Date().toISOString() })
        .eq('id', userId);
      if (error) throw error;

      set((state) => ({
        users: state.users.map((u) =>
          u.id === userId ? { ...u, permissions: { ...u.permissions, ...permissions } } : u
        ),
      }));
    } catch (error) {
      throw error;
    }
  },

  deleteUser: async (userId) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    // Check if trying to delete self or owner
    const targetUser = get().users.find(u => u.id === userId);
    if (targetUser?.role === 'owner') throw new Error('Cannot delete owner');
    if (userId === user.id) throw new Error('Cannot delete yourself');

    try {
      const { error } = await supabase.rpc('log_admin_action', {
        p_action: 'user_deleted',
        p_target_id: userId,
        p_target_role: targetUser?.role,
        p_old_value: targetUser,
      });
      if (error) throw error;

      // Note: Actual deletion should be done via Supabase Auth Admin API
      // This is a soft delete - mark as blocked
      await get().updateUserStatus(userId, 'blocked', 'Deleted by admin');
    } catch (error) {
      throw error;
    }
  },

  setFilters: (filters) => {
    set((state) => ({
      filters: { ...state.filters, ...filters, page: 1 }, // Reset to page 1 on filter change
    }));
  },

  resetFilters: () => {
    set({ filters: defaultFilters });
  },

  // ============ COACH-CLIENTS ============
  fetchCoachClients: async (coachId) => {
    set({ coachClientsLoading: true });
    try {
      let query = supabase
        .from('coach_clients')
        .select('*, coach:profiles!coach_clients_coach_id_fkey(*), client:profiles!coach_clients_client_id_fkey(*)')
        .eq('is_active', true);

      if (coachId) {
        query = query.eq('coach_id', coachId);
      }

      const { data, error } = await query;
      if (error) throw error;

      set({ coachClients: data || [] });
    } catch (error) {
      console.error('Failed to fetch coach clients:', error);
    } finally {
      set({ coachClientsLoading: false });
    }
  },

  assignCoach: async (coachId, clientId, permissions) => {
    try {
      const defaultPermissions = {
        view_workouts: true,
        view_progress: true,
        view_body_stats: false,
        view_photos: false,
        assign_programs: true,
        ...permissions,
      };

      const { error } = await supabase.from('coach_clients').insert({
        coach_id: coachId,
        client_id: clientId,
        permissions: defaultPermissions,
      });
      if (error) throw error;

      await get().fetchCoachClients();
    } catch (error) {
      throw error;
    }
  },

  unassignCoach: async (coachId, clientId) => {
    try {
      const { error } = await supabase
        .from('coach_clients')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('coach_id', coachId)
        .eq('client_id', clientId);
      if (error) throw error;

      await get().fetchCoachClients();
    } catch (error) {
      throw error;
    }
  },

  updateCoachClientPermissions: async (coachId, clientId, permissions) => {
    try {
      const { error } = await supabase
        .from('coach_clients')
        .update({ permissions, updated_at: new Date().toISOString() })
        .eq('coach_id', coachId)
        .eq('client_id', clientId);
      if (error) throw error;

      await get().fetchCoachClients();
    } catch (error) {
      throw error;
    }
  },

  // ============ ROLE PERMISSIONS ============
  fetchRolePermissions: async () => {
    try {
      const { data, error } = await supabase
        .from('role_permissions')
        .select('*')
        .order('role');
      if (error) throw error;
      set({ rolePermissions: data || [] });
    } catch (error) {
      console.error('Failed to fetch role permissions:', error);
    }
  },

  updateRolePermissions: async (role, permissions) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    // Only owner can update role permissions
    if (user.role !== 'owner') throw new Error('Only owner can update role permissions');

    try {
      const { error } = await supabase
        .from('role_permissions')
        .upsert({ role, permissions, updated_at: new Date().toISOString() });
      if (error) throw error;

      await get().fetchRolePermissions();
    } catch (error) {
      throw error;
    }
  },

  // ============ AUDIT LOGS ============
  fetchAuditLogs: async (page = 1, pageSize = 50, action) => {
    set({ auditLogsLoading: true });
    try {
      let query = supabase
        .from('admin_audit_log')
        .select('*, actor:profiles!admin_audit_log_actor_id_fkey(*), target:profiles!admin_audit_log_target_id_fkey(*)', { count: 'exact' })
        .order('created_at', { ascending: false });

      if (action) {
        query = query.eq('action', action);
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;

      set({
        auditLogs: data || [],
        auditLogsTotalCount: count || 0,
      });
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
    } finally {
      set({ auditLogsLoading: false });
    }
  },

  // ============ CONSENT ============
  fetchUserConsent: async (userId) => {
    try {
      const { data, error } = await supabase
        .from('user_consent')
        .select('*')
        .eq('user_id', userId)
        .single();
      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        set((state) => {
          const newConsents = new Map(state.userConsents);
          newConsents.set(userId, data);
          return { userConsents: newConsents };
        });
      }
      return data || null;
    } catch (error) {
      console.error('Failed to fetch user consent:', error);
      return null;
    }
  },

  updateUserConsent: async (userId, consent) => {
    try {
      const { error } = await supabase
        .from('user_consent')
        .upsert({ user_id: userId, ...consent, updated_at: new Date().toISOString() });
      if (error) throw error;

      // Update local cache
      const existing = get().userConsents.get(userId);
      set((state) => {
        const newConsents = new Map(state.userConsents);
        newConsents.set(userId, { ...existing, ...consent, user_id: userId } as UserConsent);
        return { userConsents: newConsents };
      });
    } catch (error) {
      throw error;
    }
  },

  // ============ INVITATIONS ============
  fetchInvitations: async () => {
    set({ invitationsLoading: true });
    try {
      const { data, error } = await supabase
        .from('user_invitations')
        .select('*, inviter:profiles!user_invitations_invited_by_fkey(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      set({ invitations: data || [] });
    } catch (error) {
      console.error('Failed to fetch invitations:', error);
    } finally {
      set({ invitationsLoading: false });
    }
  },

  inviteUser: async (email, role) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    try {
      const { data, error } = await supabase.rpc('invite_user', {
        p_email: email,
        p_role: role,
        p_invited_by: user.id,
      });
      if (error) throw error;

      await get().fetchInvitations();
      return { id: data, email, role, invited_by: user.id, token: '', expires_at: '', created_at: new Date().toISOString() };
    } catch (error) {
      throw error;
    }
  },

  resendInvitation: async (invitationId) => {
    try {
      const invitation = get().invitations.find(i => i.id === invitationId);
      if (!invitation) throw new Error('Invitation not found');

      // Generate new token and extend expiry
      const array = new Uint8Array(32);
      crypto.getRandomValues(array);
      const token = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');

      const { error } = await supabase
        .from('user_invitations')
        .update({
          token,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        })
        .eq('id', invitationId);
      if (error) throw error;

      await get().fetchInvitations();
    } catch (error) {
      throw error;
    }
  },

  cancelInvitation: async (invitationId) => {
    try {
      const { error } = await supabase.from('user_invitations').delete().eq('id', invitationId);
      if (error) throw error;

      set((state) => ({
        invitations: state.invitations.filter((i) => i.id !== invitationId),
      }));
    } catch (error) {
      throw error;
    }
  },

  // ============ HELPERS ============
  getCurrentUserRole: () => {
    const { user } = useAuthStore.getState();
    return user?.role || null;
  },

  isOwner: () => {
    const { user } = useAuthStore.getState();
    return user?.role === 'owner';
  },

  isAdmin: () => {
    const { user } = useAuthStore.getState();
    return user?.role === 'admin' || user?.role === 'owner';
  },

  canManageRoles: () => {
    const { user } = useAuthStore.getState();
    return user?.role === 'owner';
  },

  canManageUsers: () => {
    const { user } = useAuthStore.getState();
    return user?.role === 'owner' || user?.role === 'admin';
  },

  getRoleColor: (role) => {
    switch (role) {
      case 'owner': return 'var(--color-warning)';
      case 'admin': return 'var(--color-danger)';
      case 'coach': return 'var(--color-primary)';
      case 'user': return 'var(--color-text-secondary)';
    }
  },

  getStatusColor: (status) => {
    switch (status) {
      case 'active': return 'var(--color-success)';
      case 'inactive': return 'var(--color-text-tertiary)';
      case 'blocked': return 'var(--color-danger)';
      case 'pending': return 'var(--color-warning)';
    }
  },
}));