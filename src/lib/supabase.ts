// ============================================
// SUPABASE CLIENT
// ============================================

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://bnnaywllhrikaikhpret.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_GoNAQVBxumZuyRn9HoIpCQ_Uoa3s329';

// Create the client without strict generic typing to avoid inference issues
// The db helper functions below provide type-safe wrappers
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Helper for server-side operations (if needed)
export const createServerClient = () => {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

// Type-safe wrapper for common queries
export const db = {
  // Profile
  profile: {
    get: (userId: string) =>
      supabase.from('profiles').select('*').eq('id', userId).single(),
    upsert: (profile: Record<string, unknown>) =>
      supabase.from('profiles').upsert(profile),
    update: (userId: string, updates: Record<string, unknown>) =>
      supabase.from('profiles').update(updates).eq('id', userId),
  },

  // Body weight logs
  bodyWeight: {
    list: (userId: string, limit = 100) =>
      supabase
        .from('body_weight_logs')
        .select('*')
        .eq('user_id', userId)
        .order('logged_at', { ascending: false })
        .limit(limit),
    // Eén weging per dag. GEEN upsert: een UPDATE op deze tabel faalt in de database
    // (trigger zet updated_at, maar die kolom bestaat niet). Daarom: weging van die dag
    // eerst verwijderen en dan opnieuw toevoegen.
    add: async (log: Record<string, unknown>) => {
      await supabase
        .from('body_weight_logs')
        .delete()
        .eq('user_id', log.user_id as string)
        .eq('logged_at', log.logged_at as string);
      return supabase.from('body_weight_logs').insert(log).select().single();
    },
    delete: (id: string) => supabase.from('body_weight_logs').delete().eq('id', id),
  },

  // Body measurements
  measurements: {
    list: (userId: string, limit = 100) =>
      supabase
        .from('body_measurements')
        .select('*')
        .eq('user_id', userId)
        .order('logged_at', { ascending: false })
        .limit(limit),
    add: (measurement: Record<string, unknown>) =>
      supabase.from('body_measurements').insert(measurement),
  },

  // Progress photos
  photos: {
    list: (userId: string, limit = 50) =>
      supabase
        .from('progress_photos')
        .select('*')
        .eq('user_id', userId)
        .order('taken_at', { ascending: false })
        .limit(limit),
    add: (photo: Record<string, unknown>) =>
      supabase.from('progress_photos').insert(photo),
    delete: (id: string) => supabase.from('progress_photos').delete().eq('id', id),
  },

  // Exercises
  exercises: {
    list: (filters?: { category?: string; muscle_group?: string; equipment?: string; search?: string }) => {
      let query = supabase.from('exercises').select('*');
      if (filters?.category) query = query.eq('category', filters.category);
      if (filters?.muscle_group) query = query.eq('primary_muscle_group', filters.muscle_group);
      if (filters?.equipment) query = query.eq('equipment', filters.equipment);
      if (filters?.search) query = query.ilike('name', `%${filters.search}%`);
      return query.order('name');
    },
    get: (id: string) => supabase.from('exercises').select('*').eq('id', id).single(),
    create: (exercise: Record<string, unknown>) =>
      supabase.from('exercises').insert(exercise),
    update: (id: string, updates: Record<string, unknown>) =>
      supabase.from('exercises').update(updates).eq('id', id),
    delete: (id: string) => supabase.from('exercises').delete().eq('id', id),
  },

  // Workouts
  workouts: {
    list: (userId: string, options?: { status?: string; limit?: number; offset?: number }) => {
      let query = supabase
        .from('workouts')
        .select('*, exercises:workout_exercises(*, exercise:exercises(*), sets:workout_sets(*))')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (options?.status) query = query.eq('status', options.status);
      if (options?.limit) query = query.limit(options.limit);
      if (options?.offset) query = query.range(options.offset, options.offset + (options.limit || 20) - 1);
      return query;
    },
    // Lichte lijst (alleen datums) van afgeronde trainingen in een periode — voor de kalender
    datesBetween: (userId: string, fromIso: string, toIso: string) =>
      supabase
        .from('workouts')
        .select('id, started_at, completed_at, created_at')
        .eq('user_id', userId)
        .eq('status', 'completed')
        .gte('started_at', fromIso)
        .lt('started_at', toIso),
    get: (id: string) =>
      supabase
        .from('workouts')
        .select('*, exercises:workout_exercises(*, exercise:exercises(*), sets:workout_sets(*))')
        .eq('id', id)
        .single(),
    create: (workout: Record<string, unknown>) =>
      supabase.from('workouts').insert(workout).select().single(),
    update: (id: string, updates: Record<string, unknown>) =>
      supabase.from('workouts').update(updates).eq('id', id),
    delete: (id: string) => supabase.from('workouts').delete().eq('id', id),
    // Volledige trainingsgeschiedenis van één gebruiker wissen (oefeningen + sets gaan mee via CASCADE)
    deleteAllForUser: (userId: string) => supabase.from('workouts').delete().eq('user_id', userId),
    // Start/complete workout
    start: (id: string) =>
      supabase.from('workouts').update({ status: 'in_progress', started_at: new Date().toISOString() }).eq('id', id),
    complete: (id: string, data: { duration_seconds: number; total_volume_kg: number; total_sets: number; total_reps: number }) =>
      supabase
        .from('workouts')
        .update({ status: 'completed', completed_at: new Date().toISOString(), ...data })
        .eq('id', id),
    // Best-effort: faalt stil als de cardio-kolommen (migratie 012) nog niet bestaan
    setCardio: async (id: string, didCardio: boolean, minutes: number | null) => {
      const { error } = await supabase
        .from('workouts')
        .update({ did_cardio: didCardio, cardio_minutes: minutes })
        .eq('id', id);
      if (error) throw error;
    },
  },

  // Workout exercises
  workoutExercises: {
    create: (exercise: Record<string, unknown>) =>
      supabase.from('workout_exercises').insert(exercise).select().single(),
    update: (id: string, updates: Record<string, unknown>) =>
      supabase.from('workout_exercises').update(updates).eq('id', id),
    delete: (id: string) => supabase.from('workout_exercises').delete().eq('id', id),
    reorder: (updates: { id: string; order_index: number }[]) =>
      supabase.from('workout_exercises').upsert(updates),
  },

  // Workout sets
  workoutSets: {
    create: (set: Record<string, unknown>) =>
      supabase.from('workout_sets').insert(set).select().single(),
    update: (id: string, updates: Record<string, unknown>) =>
      supabase.from('workout_sets').update(updates).eq('id', id),
    bulkCreate: (sets: Record<string, unknown>[]) =>
      supabase.from('workout_sets').insert(sets),
    bulkUpdate: (updates: Record<string, unknown>[]) =>
      supabase.from('workout_sets').upsert(updates),
    delete: (id: string) => supabase.from('workout_sets').delete().eq('id', id),
  },

  // Programs
  programs: {
    list: (userId: string, includeTemplates = false) => {
      let query = supabase.from('programs').select('*, days:program_days(*, exercises:program_exercises(*, exercise:exercises(*)))').eq('user_id', userId);
      if (!includeTemplates) query = query.eq('is_template', false);
      return query.order('created_at', { ascending: false });
    },
    get: (id: string) =>
      supabase.from('programs').select('*, days:program_days(*, exercises:program_exercises(*, exercise:exercises(*)))').eq('id', id).single(),
    create: (program: Record<string, unknown>) =>
      supabase.from('programs').insert(program).select().single(),
    update: (id: string, updates: Record<string, unknown>) =>
      supabase.from('programs').update(updates).eq('id', id),
    delete: (id: string) => supabase.from('programs').delete().eq('id', id),
    // Templates
    templates: (category?: string) => {
      let query = supabase.from('programs').select('*, days:program_days(*, exercises:program_exercises(*, exercise:exercises(*)))').eq('is_template', true).eq('is_official', true);
      if (category) query = query.eq('template_category', category);
      return query.order('name');
    },
  },

  // Program days & exercises
  programDays: {
    create: (day: Record<string, unknown>) =>
      supabase.from('program_days').insert(day).select().single(),
    deleteByProgram: (programId: string) =>
      supabase.from('program_days').delete().eq('program_id', programId),
  },
  programExercises: {
    bulkCreate: (rows: Record<string, unknown>[]) =>
      supabase.from('program_exercises').insert(rows),
  },

  // Personal Records
  personalRecords: {
    list: (userId: string) =>
      supabase.from('personal_records').select('*, exercise:exercises(*)').eq('user_id', userId).order('achieved_at', { ascending: false }),
    getByExercise: (userId: string, exerciseId: string) =>
      supabase.from('personal_records').select('*').eq('user_id', userId).eq('exercise_id', exerciseId).order('value', { ascending: false }),
  },

  // Goals
  goals: {
    list: (userId: string) =>
      supabase.from('goals').select('*, exercise:exercises(*)').eq('user_id', userId).eq('is_active', true).order('created_at', { ascending: false }),
    create: (goal: Record<string, unknown>) =>
      supabase.from('goals').insert(goal).select().single(),
    update: (id: string, updates: Record<string, unknown>) =>
      supabase.from('goals').update(updates).eq('id', id),
    delete: (id: string) => supabase.from('goals').delete().eq('id', id),
  },

  // Streaks
  streaks: {
    get: (userId: string) =>
      supabase.from('streaks').select('*').eq('user_id', userId).single(),
    resetForUser: (userId: string) =>
      supabase.from('streaks').update({ current_count: 0, last_workout_date: null }).eq('user_id', userId),
  },

  // Badges
  badges: {
    list: (userId: string) =>
      supabase.from('badges').select('*').eq('user_id', userId).order('earned_at', { ascending: false }),
  },

  // Friends
  friends: {
    list: (userId: string) =>
      supabase.from('friends').select('*, friend:profiles!friends_friend_id_fkey(*)').eq('user_id', userId).eq('status', 'accepted'),
    requests: (userId: string) =>
      supabase.from('friends').select('*, requester:profiles!friends_user_id_fkey(*)').eq('friend_id', userId).eq('status', 'pending'),
    sentRequests: (userId: string) =>
      supabase.from('friends').select('*, friend:profiles!friends_friend_id_fkey(*)').eq('user_id', userId).eq('status', 'pending'),
    sendRequest: (userId: string, friendId: string) =>
      supabase.from('friends').insert({ user_id: userId, friend_id: friendId, status: 'pending' }),
    accept: (id: string) =>
      supabase.from('friends').update({ status: 'accepted' }).eq('id', id),
    reject: (id: string) =>
      supabase.from('friends').delete().eq('id', id),
    remove: (id: string) =>
      supabase.from('friends').delete().eq('id', id),
    search: (query: string) =>
      supabase.from('profiles').select('id, full_name, email, avatar_url').ilike('full_name', `%${query}%`).limit(10),
  },

  // Activity feed
  activity: {
    list: (userId: string, limit = 50) =>
      supabase.from('activity_feed').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(limit),
    feed: (userIds: string[], limit = 50) =>
      supabase.from('activity_feed').select('*, user:profiles(*)').in('user_id', userIds).order('created_at', { ascending: false }).limit(limit),
  },

  // Settings
  settings: {
    get: (userId: string) =>
      supabase.from('user_settings').select('*').eq('user_id', userId).single(),
    upsert: (settings: Record<string, unknown>) =>
      supabase.from('user_settings').upsert(settings, { onConflict: 'user_id' }),
  },

  // Calculated 1RM (from view)
  calculated1RM: {
    list: (userId: string, exerciseId?: string) => {
      let query = supabase.from('calculated_1rm').select('*').eq('user_id', userId).order('date', { ascending: false });
      if (exerciseId) query = query.eq('exercise_id', exerciseId);
      return query;
    },
  },

  // Weekly stats (from view)
  weeklyStats: {
    list: (userId: string, weeks = 12) =>
      supabase.from('weekly_stats').select('*').eq('user_id', userId).order('week_start', { ascending: false }).limit(weeks),
  },

  // Muscle group volume (from view)
  muscleGroupVolume: {
    list: (userId: string, weeks = 4) =>
      supabase.from('muscle_group_volume').select('*').eq('user_id', userId).gte('week_start', new Date(Date.now() - weeks * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]),
  },
};

// Auth helpers
export const auth = {
  signUp: (email: string, password: string, metadata?: Record<string, string>) =>
    supabase.auth.signUp({ email, password, options: { data: metadata } }),
  signIn: (email: string, password: string) =>
    supabase.auth.signInWithPassword({ email, password }),
  signOut: () => supabase.auth.signOut(),
  resetPassword: (email: string) =>
    supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }),
  updatePassword: (password: string) =>
    supabase.auth.updateUser({ password }),
  getSession: () => supabase.auth.getSession(),
  getUser: () => supabase.auth.getUser(),
  onAuthStateChange: (callback: (event: string, session: unknown) => void) =>
    supabase.auth.onAuthStateChange(callback),
};

// Storage helpers
export const storage = {
  uploadAvatar: (userId: string, file: File) =>
    supabase.storage.from('avatars').upload(`${userId}/${Date.now()}-${file.name}`, file, { upsert: false }),
  uploadProgressPhoto: (userId: string, file: File) =>
    supabase.storage.from('progress-photos').upload(`${userId}/${Date.now()}-${file.name}`, file, { upsert: false }),
  getPublicUrl: (bucket: string, path: string) =>
    supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl,
  deleteFile: (bucket: string, path: string) =>
    supabase.storage.from(bucket).remove([path]),
};

// Realtime subscriptions
export const subscribe = {
  workouts: (userId: string, callback: (payload: unknown) => void) =>
    supabase
      .channel(`workouts:${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workouts', filter: `user_id=eq.${userId}` }, callback)
      .subscribe(),
  friends: (userId: string, callback: (payload: unknown) => void) =>
    supabase
      .channel(`friends:${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friends', filter: `user_id=eq.${userId}` }, callback)
      .subscribe(),
  activity: (userIds: string[], callback: (payload: unknown) => void) =>
    supabase
      .channel(`activity:${userIds.join(',')}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_feed', filter: `user_id=in.(${userIds.join(',')})` }, callback)
      .subscribe(),
  unsubscribe: (channelName: string) => supabase.removeChannel(supabase.channel(channelName)),
};