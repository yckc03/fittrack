// ============================================
// TYPE DEFINITIONS
// ============================================

export type UserRole = 'owner' | 'admin' | 'coach' | 'user';
export type UserStatus = 'active' | 'inactive' | 'blocked' | 'pending';

export type UserProfile = {
  id: string;
  email: string;
  full_name?: string;
  phone_number?: string;
  avatar_url?: string;
  date_of_birth?: string;
  birth_date?: string; // Alias for date_of_birth
  height_cm?: number;
  gender?: 'male' | 'female' | 'other';
  experience_level?: 'beginner' | 'intermediate' | 'advanced';
  goal?: 'strength' | 'hypertrophy' | 'endurance' | 'weight_loss' | 'general';
  fitness_goal?: 'lose_weight' | 'build_muscle' | 'strength' | 'endurance' | 'maintain' | 'general'; // Extended goal types
  preferred_unit?: 'metric' | 'imperial';
  language?: 'tr' | 'en' | 'nl';
  theme?: 'light' | 'dark' | 'system';
  onboarding_completed?: boolean;
  role: UserRole;
  status: UserStatus;
  invited_by?: string;
  invited_at?: string;
  activated_at?: string;
  last_active_at?: string;
  permissions?: Record<string, boolean>;
  is_online?: boolean;
  workout_count?: number;
  total_volume_kg?: number;
  created_at: string;
  updated_at: string;
};

export type CoachClient = {
  id: string;
  coach_id: string;
  client_id: string;
  coach?: UserProfile;
  client?: UserProfile;
  assigned_at: string;
  assigned_by?: string;
  is_active: boolean;
  permissions: {
    view_workouts: boolean;
    view_progress: boolean;
    view_body_stats: boolean;
    view_photos: boolean;
    assign_programs: boolean;
  };
  created_at: string;
  updated_at: string;
};

export type RolePermissions = {
  id: string;
  role: UserRole;
  permissions: Record<string, boolean>;
  description?: string;
  created_at: string;
  updated_at: string;
};

export type AdminAuditLog = {
  id: string;
  actor_id: string;
  actor_role: UserRole;
  action: string;
  target_id?: string;
  target_role?: UserRole;
  old_value?: Record<string, unknown>;
  new_value?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  actor?: UserProfile;
  target?: UserProfile;
};

export type UserConsent = {
  id: string;
  user_id: string;
  allow_admin_view_workouts: boolean;
  allow_admin_view_progress: boolean;
  allow_admin_view_body_stats: boolean;
  allow_admin_view_photos: boolean;
  allow_coach_view_workouts: boolean;
  allow_coach_view_progress: boolean;
  allow_coach_view_body_stats: boolean;
  allow_coach_view_photos: boolean;
  allow_program_assignment: boolean;
  allow_admin_messages: boolean;
  allow_coach_messages: boolean;
  created_at: string;
  updated_at: string;
};

export type UserInvitation = {
  id: string;
  email: string;
  role: UserRole;
  invited_by: string;
  inviter?: UserProfile;
  token: string;
  expires_at: string;
  accepted_at?: string;
  created_at: string;
};

export type UserManagementFilters = {
  search?: string;
  role?: UserRole | 'all';
  status?: UserStatus | 'all';
  sortBy?: 'name' | 'email' | 'role' | 'status' | 'created_at' | 'last_active_at';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
};

export type BodyWeightLog = {
  id: string;
  user_id: string;
  weight_kg: number;
  body_fat_pct?: number;
  muscle_mass_kg?: number;
  note?: string;
  logged_at: string;
  created_at: string;
};

export type BodyMeasurement = {
  id: string;
  user_id: string;
  chest_cm?: number;
  waist_cm?: number;
  hips_cm?: number;
  left_arm_cm?: number;
  right_arm_cm?: number;
  left_thigh_cm?: number;
  right_thigh_cm?: number;
  left_calf_cm?: number;
  right_calf_cm?: number;
  neck_cm?: number;
  logged_at: string;
  created_at: string;
};

export type ProgressPhoto = {
  id: string;
  user_id: string;
  /** Pad in de privé opslag (bv. "<user-id>/123-front.jpg") */
  photo_url: string;
  /** Tijdelijke, ondertekende link om de foto te tonen (alleen in de app) */
  display_url?: string;
  type: 'front' | 'back' | 'side_left' | 'side_right';
  weight_kg?: number;
  note?: string;
  is_private: boolean;
  taken_at: string;
  created_at: string;
  checkin_id?: string;
  file_size_bytes?: number;
  original_width?: number;
  original_height?: number;
  compressed?: boolean;
};

export type ProgressCheckinSettings = {
  id: string;
  user_id: string;
  enabled: boolean;
  frequency_days: number;
  reminder_time: string;
  last_reminder_sent?: string;
  next_reminder_date: string;
  photo_types: ('front' | 'back' | 'side_left' | 'side_right')[];
  created_at: string;
  updated_at: string;
};

export type ProgressCheckinLog = {
  id: string;
  user_id: string;
  checkin_date: string;
  reminder_sent: boolean;
  reminder_sent_at?: string;
  completed: boolean;
  completed_at?: string;
  photos_taken: number;
  weight_kg?: number;
  created_at: string;
};

export type MonthlyPhotoComparison = {
  checkin_date: string;
  front_photo?: string;
  back_photo?: string;
  side_left_photo?: string;
  side_right_photo?: string;
  weight_kg?: number;
  body_fat_pct?: number;
  chest_cm?: number;
  waist_cm?: number;
  hips_cm?: number;
};

export type Exercise = {
  id: string;
  name: string;
  name_en?: string;
  name_nl?: string;
  category: 'compound' | 'isolation' | 'machine' | 'cardio' | 'core' | 'mobility';
  primary_muscle_group: MuscleGroup;
  secondary_muscle_groups?: MuscleGroup[];
  equipment: EquipmentType;
  movement_pattern?: MovementPattern;
  force_type?: 'push' | 'pull' | 'static' | 'cardio';
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  instructions?: string;
  instructions_en?: string;
  instructions_nl?: string;
  video_url?: string;
  image_url?: string;
  is_custom: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
};

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'lower_back'
  | 'glutes'
  | 'quadriceps'
  | 'hamstrings'
  | 'calves'
  | 'adductors'
  | 'abductors'
  | 'traps'
  | 'rear_delts'
  | 'lats'
  | 'cardio'
  | 'full_body';

export type EquipmentType =
  | 'barbell'
  | 'dumbbell'
  | 'kettlebell'
  | 'cable'
  | 'machine'
  | 'bodyweight'
  | 'bands'
  | 'smith_machine'
  | 'plate_loaded'
  | 'other';

export type MovementPattern =
  | 'horizontal_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'knee_dominant'
  | 'hip_dominant'
  | 'lunge'
  | 'carry'
  | 'rotation'
  | 'anti_rotation'
  | 'flexion'
  | 'extension';

export type Workout = {
  id: string;
  user_id: string;
  program_id?: string;
  name: string;
  description?: string;
  status: 'planned' | 'in_progress' | 'completed' | 'cancelled';
  started_at?: string;
  completed_at?: string;
  duration_seconds?: number;
  total_volume_kg?: number;
  total_sets?: number;
  total_reps?: number;
  notes?: string;
  rpe_average?: number;
  did_cardio?: boolean;
  cardio_minutes?: number | null;
  created_at: string;
  updated_at: string;
  exercises?: WorkoutExercise[];
};

export type WorkoutExercise = {
  id: string;
  workout_id: string;
  exercise_id: string;
  exercise?: Exercise;
  order_index: number;
  superset_id?: string;
  superset_order?: number;
  target_sets: number;
  target_reps?: number;
  target_weight_kg?: number;
  target_rpe?: number;
  rest_seconds?: number;
  notes?: string;
  sets: WorkoutSet[];
  /** Alleen tijdens een actieve training: bovengrens van het herhalingsbereik uit het programma */
  target_reps_max?: number;
  /** Alleen tijdens een actieve training: afgewerkte sets van de vorige keer (kg × herhalingen) */
  previous_sets?: { weight_kg: number; reps: number }[];
  created_at: string;
  updated_at: string;
};

export type WorkoutSet = {
  id: string;
  workout_exercise_id: string;
  set_number: number;
  type: 'normal' | 'warmup' | 'drop' | 'failure' | 'amrap';
  weight_kg?: number;
  reps?: number;
  duration_seconds?: number;
  distance_meters?: number;
  rpe?: number;
  rir?: number;
  completed: boolean;
  completed_at?: string;
  /** Overgeslagen tijdens de training (niet gedaan, telt niet mee en wordt niet opgeslagen) */
  skipped?: boolean;
  rest_seconds?: number;
  is_personal_record: boolean;
  pr_type?: 'weight' | 'reps' | 'volume' | '1rm';
  created_at: string;
  updated_at: string;
};

export type Program = {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  schedule_type: 'fixed_days' | 'interval' | 'flexible';
  schedule_data: ScheduleData;
  is_active: boolean;
  is_template: boolean;
  template_category?: string;
  created_at: string;
  updated_at: string;
  days?: ProgramDay[];
};

export type ScheduleData = {
  days_per_week?: number;
  day_names?: string[];
  interval_days?: number;
  rest_days?: number[];
};

export type ProgramDay = {
  id: string;
  program_id: string;
  name: string;
  day_order: number;
  day_name?: string;
  exercises: ProgramExercise[];
  created_at: string;
  updated_at: string;
};

export type ProgramExercise = {
  id: string;
  program_day_id: string;
  exercise_id: string;
  exercise?: Exercise;
  order_index: number;
  superset_id?: string;
  superset_order?: number;
  target_sets: number;
  target_reps_min?: number;
  target_reps_max?: number;
  target_weight_kg?: number;
  target_rpe?: number;
  rest_seconds?: number;
  progression_type?: 'linear' | 'double' | 'wave' | 'rpe_based' | 'none';
  progression_data?: ProgressionData;
  notes?: string;
  created_at: string;
  updated_at: string;
};

export type ProgressionData = {
  weight_increment_kg?: number;
  rep_increment?: number;
  rpe_target?: number;
  deload_every_weeks?: number;
  deload_percentage?: number;
};

export type PersonalRecord = {
  id: string;
  user_id: string;
  exercise_id: string;
  exercise?: Exercise;
  record_type: 'weight' | 'reps' | 'volume' | '1rm_epley' | '1rm_brzycki' | 'duration' | 'distance';
  value: number;
  weight_kg?: number;
  reps?: number;
  set_id?: string;
  workout_id?: string;
  achieved_at: string;
  created_at: string;
};

export type Calculated1RM = {
  exercise_id: string;
  exercise_name: string;
  date: string;
  weight_kg: number;
  reps: number;
  epley_1rm: number;
  brzycki_1rm: number;
  lombardi_1rm: number;
  mayhew_1rm: number;
  wendler_1rm: number;
  average_1rm: number;
};

export type Goal = {
  id: string;
  user_id: string;
  type: 'body_weight' | 'body_fat' | 'strength' | 'volume' | 'frequency' | 'streak' | 'measurement' | 'custom';
  target_value: number;
  current_value: number;
  unit: string;
  exercise_id?: string;
  exercise?: Exercise;
  muscle_group?: MuscleGroup;
  deadline?: string;
  is_active: boolean;
  achieved_at?: string;
  created_at: string;
  updated_at: string;
};

export type Streak = {
  id: string;
  user_id: string;
  type: 'workout_days' | 'workout_weeks' | 'no_missed_days';
  current_count: number;
  longest_count: number;
  last_workout_date?: string;
  updated_at: string;
};

export type Badge = {
  id: string;
  user_id: string;
  badge_key: string;
  name: string;
  name_en?: string;
  name_nl?: string;
  description?: string;
  description_en?: string;
  description_nl?: string;
  category: 'strength' | 'consistency' | 'volume' | 'body' | 'social' | 'special';
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  icon: string;
  earned_at: string;
  metadata?: Record<string, unknown>;
};

export type Friend = {
  id: string;
  user_id: string;
  friend_id: string;
  friend?: UserProfile;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
};

export type ActivityFeed = {
  id: string;
  user_id: string;
  type: 'workout_completed' | 'pr_achieved' | 'badge_earned' | 'goal_achieved' | 'program_started' | 'weight_logged';
  title: string;
  description?: string;
  metadata?: Record<string, unknown>;
  is_public: boolean;
  created_at: string;
};

export type WorkoutTemplate = {
  id: string;
  name: string;
  name_en?: string;
  name_nl?: string;
  description?: string;
  category: 'strength' | 'hypertrophy' | 'powerlifting' | 'bodybuilding' | 'crossfit' | 'general';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  duration_weeks?: number;
  days_per_week: number;
  is_official: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
  days?: TemplateDay[];
};

export type TemplateDay = {
  id: string;
  template_id: string;
  name: string;
  day_order: number;
  exercises: TemplateExercise[];
};

export type TemplateExercise = {
  id: string;
  template_day_id: string;
  exercise_id: string;
  exercise?: Exercise;
  order_index: number;
  target_sets: number;
  target_reps_min?: number;
  target_reps_max?: number;
  target_rpe?: number;
  rest_seconds?: number;
};

export type UserSettings = {
  id: string;
  user_id: string;
  notifications_push: boolean;
  notifications_email: boolean;
  rest_timer_sound: boolean;
  haptic_feedback: boolean;
  auto_rest_timer: boolean;
  default_rest_seconds: number;
  plate_calculator_enabled: boolean;
  bar_weight_kg: number;
  available_plates_kg: number[];
  language: 'tr' | 'en' | 'nl';
  theme: 'light' | 'dark' | 'system';
  date_format: 'DD.MM.YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
  time_format: '24h' | '12h';
  share_workouts_by_default: boolean;
  share_body_stats_by_default: boolean;
  created_at: string;
  updated_at: string;
};

// API Response types
export type PaginatedResponse<T> = {
  data: T[];
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
};

export type ApiError = {
  message: string;
  code?: string;
  details?: string;
};

// Chart data types
export type VolumeDataPoint = {
  date: string;
  volume_kg: number;
  workout_count: number;
};

export type ExerciseProgressPoint = {
  date: string;
  weight_kg: number;
  reps: number;
  volume_kg: number;
  epley_1rm: number;
  brzycki_1rm: number;
  rpe?: number;
};

export type MuscleGroupVolume = {
  muscle_group: MuscleGroup;
  sets: number;
  volume_kg: number;
  percentage: number;
};

export type WeeklyStats = {
  week_start: string;
  workouts: number;
  total_volume_kg: number;
  total_sets: number;
  total_duration_min: number;
  muscle_groups: MuscleGroupVolume[];
};

export type MonthlyComparison = {
  month: string;
  workouts: number;
  volume_kg: number;
  avg_rpe: number;
  prs_count: number;
  vs_previous_month_pct: number;
};