// ============================================
// DATABASE TYPES (Generated from Supabase schema)
// ============================================

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          date_of_birth: string | null;
          height_cm: number | null;
          gender: 'male' | 'female' | 'other' | null;
          experience_level: 'beginner' | 'intermediate' | 'advanced' | null;
          goal: 'strength' | 'hypertrophy' | 'endurance' | 'weight_loss' | 'general' | null;
          preferred_unit: 'metric' | 'imperial' | null;
          language: 'tr' | 'en' | 'nl' | null;
          theme: 'light' | 'dark' | 'system' | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          date_of_birth?: string | null;
          height_cm?: number | null;
          gender?: 'male' | 'female' | 'other' | null;
          experience_level?: 'beginner' | 'intermediate' | 'advanced' | null;
          goal?: 'strength' | 'hypertrophy' | 'endurance' | 'weight_loss' | 'general' | null;
          preferred_unit?: 'metric' | 'imperial' | null;
          language?: 'tr' | 'en' | 'nl' | null;
          theme?: 'light' | 'dark' | 'system' | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          date_of_birth?: string | null;
          height_cm?: number | null;
          gender?: 'male' | 'female' | 'other' | null;
          experience_level?: 'beginner' | 'intermediate' | 'advanced' | null;
          goal?: 'strength' | 'hypertrophy' | 'endurance' | 'weight_loss' | 'general' | null;
          preferred_unit?: 'metric' | 'imperial' | null;
          language?: 'tr' | 'en' | 'nl' | null;
          theme?: 'light' | 'dark' | 'system' | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      body_weight_logs: {
        Row: {
          id: string;
          user_id: string;
          weight_kg: number;
          body_fat_pct: number | null;
          muscle_mass_kg: number | null;
          note: string | null;
          logged_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          weight_kg: number;
          body_fat_pct?: number | null;
          muscle_mass_kg?: number | null;
          note?: string | null;
          logged_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          weight_kg?: number;
          body_fat_pct?: number | null;
          muscle_mass_kg?: number | null;
          note?: string | null;
          logged_at?: string;
          created_at?: string;
        };
      };
      body_measurements: {
        Row: {
          id: string;
          user_id: string;
          chest_cm: number | null;
          waist_cm: number | null;
          hips_cm: number | null;
          left_arm_cm: number | null;
          right_arm_cm: number | null;
          left_thigh_cm: number | null;
          right_thigh_cm: number | null;
          left_calf_cm: number | null;
          right_calf_cm: number | null;
          neck_cm: number | null;
          logged_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          chest_cm?: number | null;
          waist_cm?: number | null;
          hips_cm?: number | null;
          left_arm_cm?: number | null;
          right_arm_cm?: number | null;
          left_thigh_cm?: number | null;
          right_thigh_cm?: number | null;
          left_calf_cm?: number | null;
          right_calf_cm?: number | null;
          neck_cm?: number | null;
          logged_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          chest_cm?: number | null;
          waist_cm?: number | null;
          hips_cm?: number | null;
          left_arm_cm?: number | null;
          right_arm_cm?: number | null;
          left_thigh_cm?: number | null;
          right_thigh_cm?: number | null;
          left_calf_cm?: number | null;
          right_calf_cm?: number | null;
          neck_cm?: number | null;
          logged_at?: string;
          created_at?: string;
        };
      };
      progress_photos: {
        Row: {
          id: string;
          user_id: string;
          photo_url: string;
          type: 'front' | 'back' | 'side_left' | 'side_right';
          weight_kg: number | null;
          note: string | null;
          is_private: boolean;
          taken_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          photo_url: string;
          type: 'front' | 'back' | 'side_left' | 'side_right';
          weight_kg?: number | null;
          note?: string | null;
          is_private?: boolean;
          taken_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          photo_url?: string;
          type?: 'front' | 'back' | 'side_left' | 'side_right';
          weight_kg?: number | null;
          note?: string | null;
          is_private?: boolean;
          taken_at?: string;
          created_at?: string;
        };
      };
      exercises: {
        Row: {
          id: string;
          name: string;
          name_en: string | null;
          name_nl: string | null;
          category: 'compound' | 'isolation' | 'machine' | 'cardio' | 'core' | 'mobility';
          primary_muscle_group: string;
          secondary_muscle_groups: string[] | null;
          equipment: string;
          movement_pattern: string | null;
          force_type: 'push' | 'pull' | 'static' | 'cardio' | null;
          difficulty: 'beginner' | 'intermediate' | 'advanced' | null;
          instructions: string | null;
          instructions_en: string | null;
          instructions_nl: string | null;
          video_url: string | null;
          image_url: string | null;
          is_custom: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_en?: string | null;
          name_nl?: string | null;
          category: 'compound' | 'isolation' | 'machine' | 'cardio' | 'core' | 'mobility';
          primary_muscle_group: string;
          secondary_muscle_groups?: string[] | null;
          equipment: string;
          movement_pattern?: string | null;
          force_type?: 'push' | 'pull' | 'static' | 'cardio' | null;
          difficulty?: 'beginner' | 'intermediate' | 'advanced' | null;
          instructions?: string | null;
          instructions_en?: string | null;
          instructions_nl?: string | null;
          video_url?: string | null;
          image_url?: string | null;
          is_custom?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          name_en?: string | null;
          name_nl?: string | null;
          category?: 'compound' | 'isolation' | 'machine' | 'cardio' | 'core' | 'mobility';
          primary_muscle_group?: string;
          secondary_muscle_groups?: string[] | null;
          equipment?: string;
          movement_pattern?: string | null;
          force_type?: 'push' | 'pull' | 'static' | 'cardio' | null;
          difficulty?: 'beginner' | 'intermediate' | 'advanced' | null;
          instructions?: string | null;
          instructions_en?: string | null;
          instructions_nl?: string | null;
          video_url?: string | null;
          image_url?: string | null;
          is_custom?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      workouts: {
        Row: {
          id: string;
          user_id: string;
          program_id: string | null;
          name: string;
          description: string | null;
          status: 'planned' | 'in_progress' | 'completed' | 'cancelled';
          started_at: string | null;
          completed_at: string | null;
          duration_seconds: number | null;
          total_volume_kg: number | null;
          total_sets: number | null;
          total_reps: number | null;
          notes: string | null;
          rpe_average: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          program_id?: string | null;
          name: string;
          description?: string | null;
          status?: 'planned' | 'in_progress' | 'completed' | 'cancelled';
          started_at?: string | null;
          completed_at?: string | null;
          duration_seconds?: number | null;
          total_volume_kg?: number | null;
          total_sets?: number | null;
          total_reps?: number | null;
          notes?: string | null;
          rpe_average?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          program_id?: string | null;
          name?: string;
          description?: string | null;
          status?: 'planned' | 'in_progress' | 'completed' | 'cancelled';
          started_at?: string | null;
          completed_at?: string | null;
          duration_seconds?: number | null;
          total_volume_kg?: number | null;
          total_sets?: number | null;
          total_reps?: number | null;
          notes?: string | null;
          rpe_average?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      workout_exercises: {
        Row: {
          id: string;
          workout_id: string;
          exercise_id: string;
          order_index: number;
          superset_id: string | null;
          superset_order: number | null;
          target_sets: number;
          target_reps: number | null;
          target_weight_kg: number | null;
          target_rpe: number | null;
          rest_seconds: number | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workout_id: string;
          exercise_id: string;
          order_index: number;
          superset_id?: string | null;
          superset_order?: number | null;
          target_sets: number;
          target_reps?: number | null;
          target_weight_kg?: number | null;
          target_rpe?: number | null;
          rest_seconds?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workout_id?: string;
          exercise_id?: string;
          order_index?: number;
          superset_id?: string | null;
          superset_order?: number | null;
          target_sets?: number;
          target_reps?: number | null;
          target_weight_kg?: number | null;
          target_rpe?: number | null;
          rest_seconds?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      workout_sets: {
        Row: {
          id: string;
          workout_exercise_id: string;
          set_number: number;
          type: 'normal' | 'warmup' | 'drop' | 'failure' | 'amrap';
          weight_kg: number | null;
          reps: number | null;
          duration_seconds: number | null;
          distance_meters: number | null;
          rpe: number | null;
          rir: number | null;
          completed: boolean;
          completed_at: string | null;
          rest_seconds: number | null;
          is_personal_record: boolean;
          pr_type: 'weight' | 'reps' | 'volume' | '1rm' | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workout_exercise_id: string;
          set_number: number;
          type?: 'normal' | 'warmup' | 'drop' | 'failure' | 'amrap';
          weight_kg?: number | null;
          reps?: number | null;
          duration_seconds?: number | null;
          distance_meters?: number | null;
          rpe?: number | null;
          rir?: number | null;
          completed?: boolean;
          completed_at?: string | null;
          rest_seconds?: number | null;
          is_personal_record?: boolean;
          pr_type?: 'weight' | 'reps' | 'volume' | '1rm' | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workout_exercise_id?: string;
          set_number?: number;
          type?: 'normal' | 'warmup' | 'drop' | 'failure' | 'amrap';
          weight_kg?: number | null;
          reps?: number | null;
          duration_seconds?: number | null;
          distance_meters?: number | null;
          rpe?: number | null;
          rir?: number | null;
          completed?: boolean;
          completed_at?: string | null;
          rest_seconds?: number | null;
          is_personal_record?: boolean;
          pr_type?: 'weight' | 'reps' | 'volume' | '1rm' | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      programs: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string | null;
          schedule_type: 'fixed_days' | 'interval' | 'flexible';
          schedule_data: Json;
          is_active: boolean;
          is_template: boolean;
          template_category: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string | null;
          schedule_type?: 'fixed_days' | 'interval' | 'flexible';
          schedule_data?: Json;
          is_active?: boolean;
          is_template?: boolean;
          template_category?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          description?: string | null;
          schedule_type?: 'fixed_days' | 'interval' | 'flexible';
          schedule_data?: Json;
          is_active?: boolean;
          is_template?: boolean;
          template_category?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      program_days: {
        Row: {
          id: string;
          program_id: string;
          name: string;
          day_order: number;
          day_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          program_id: string;
          name: string;
          day_order: number;
          day_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          program_id?: string;
          name?: string;
          day_order?: number;
          day_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      program_exercises: {
        Row: {
          id: string;
          program_day_id: string;
          exercise_id: string;
          order_index: number;
          superset_id: string | null;
          superset_order: number | null;
          target_sets: number;
          target_reps_min: number | null;
          target_reps_max: number | null;
          target_weight_kg: number | null;
          target_rpe: number | null;
          rest_seconds: number | null;
          progression_type: 'linear' | 'double' | 'wave' | 'rpe_based' | 'none' | null;
          progression_data: Json | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          program_day_id: string;
          exercise_id: string;
          order_index: number;
          superset_id?: string | null;
          superset_order?: number | null;
          target_sets: number;
          target_reps_min?: number | null;
          target_reps_max?: number | null;
          target_weight_kg?: number | null;
          target_rpe?: number | null;
          rest_seconds?: number | null;
          progression_type?: 'linear' | 'double' | 'wave' | 'rpe_based' | 'none' | null;
          progression_data?: Json | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          program_day_id?: string;
          exercise_id?: string;
          order_index?: number;
          superset_id?: string | null;
          superset_order?: number | null;
          target_sets?: number;
          target_reps_min?: number | null;
          target_reps_max?: number | null;
          target_weight_kg?: number | null;
          target_rpe?: number | null;
          rest_seconds?: number | null;
          progression_type?: 'linear' | 'double' | 'wave' | 'rpe_based' | 'none' | null;
          progression_data?: Json | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      personal_records: {
        Row: {
          id: string;
          user_id: string;
          exercise_id: string;
          record_type: 'weight' | 'reps' | 'volume' | '1rm_epley' | '1rm_brzycki' | 'duration' | 'distance';
          value: number;
          weight_kg: number | null;
          reps: number | null;
          set_id: string | null;
          workout_id: string | null;
          achieved_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          exercise_id: string;
          record_type: 'weight' | 'reps' | 'volume' | '1rm_epley' | '1rm_brzycki' | 'duration' | 'distance';
          value: number;
          weight_kg?: number | null;
          reps?: number | null;
          set_id?: string | null;
          workout_id?: string | null;
          achieved_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          exercise_id?: string;
          record_type?: 'weight' | 'reps' | 'volume' | '1rm_epley' | '1rm_brzycki' | 'duration' | 'distance';
          value?: number;
          weight_kg?: number | null;
          reps?: number | null;
          set_id?: string | null;
          workout_id?: string | null;
          achieved_at?: string;
          created_at?: string;
        };
      };
      goals: {
        Row: {
          id: string;
          user_id: string;
          type: 'body_weight' | 'body_fat' | 'strength' | 'volume' | 'frequency' | 'streak' | 'measurement' | 'custom';
          target_value: number;
          current_value: number;
          unit: string;
          exercise_id: string | null;
          muscle_group: string | null;
          deadline: string | null;
          is_active: boolean;
          achieved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: 'body_weight' | 'body_fat' | 'strength' | 'volume' | 'frequency' | 'streak' | 'measurement' | 'custom';
          target_value: number;
          current_value?: number;
          unit: string;
          exercise_id?: string | null;
          muscle_group?: string | null;
          deadline?: string | null;
          is_active?: boolean;
          achieved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: 'body_weight' | 'body_fat' | 'strength' | 'volume' | 'frequency' | 'streak' | 'measurement' | 'custom';
          target_value?: number;
          current_value?: number;
          unit?: string;
          exercise_id?: string | null;
          muscle_group?: string | null;
          deadline?: string | null;
          is_active?: boolean;
          achieved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      streaks: {
        Row: {
          id: string;
          user_id: string;
          type: 'workout_days' | 'workout_weeks' | 'no_missed_days';
          current_count: number;
          longest_count: number;
          last_workout_date: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: 'workout_days' | 'workout_weeks' | 'no_missed_days';
          current_count?: number;
          longest_count?: number;
          last_workout_date?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: 'workout_days' | 'workout_weeks' | 'no_missed_days';
          current_count?: number;
          longest_count?: number;
          last_workout_date?: string | null;
          updated_at?: string;
        };
      };
      badges: {
        Row: {
          id: string;
          user_id: string;
          badge_key: string;
          name: string;
          name_en: string | null;
          name_nl: string | null;
          description: string | null;
          description_en: string | null;
          description_nl: string | null;
          category: 'strength' | 'consistency' | 'volume' | 'body' | 'social' | 'special';
          rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
          icon: string;
          earned_at: string;
          metadata: Json | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          badge_key: string;
          name: string;
          name_en?: string | null;
          name_nl?: string | null;
          description?: string | null;
          description_en?: string | null;
          description_nl?: string | null;
          category?: 'strength' | 'consistency' | 'volume' | 'body' | 'social' | 'special';
          rarity?: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
          icon: string;
          earned_at?: string;
          metadata?: Json | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          badge_key?: string;
          name?: string;
          name_en?: string | null;
          name_nl?: string | null;
          description?: string | null;
          description_en?: string | null;
          description_nl?: string | null;
          category?: 'strength' | 'consistency' | 'volume' | 'body' | 'social' | 'special';
          rarity?: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
          icon?: string;
          earned_at?: string;
          metadata?: Json | null;
        };
      };
      friends: {
        Row: {
          id: string;
          user_id: string;
          friend_id: string;
          status: 'pending' | 'accepted' | 'blocked';
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          friend_id: string;
          status?: 'pending' | 'accepted' | 'blocked';
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          friend_id?: string;
          status?: 'pending' | 'accepted' | 'blocked';
          created_at?: string;
        };
      };
      activity_feed: {
        Row: {
          id: string;
          user_id: string;
          type: 'workout_completed' | 'pr_achieved' | 'badge_earned' | 'goal_achieved' | 'program_started' | 'weight_logged';
          title: string;
          description: string | null;
          metadata: Json | null;
          is_public: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: 'workout_completed' | 'pr_achieved' | 'badge_earned' | 'goal_achieved' | 'program_started' | 'weight_logged';
          title: string;
          description?: string | null;
          metadata?: Json | null;
          is_public?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: 'workout_completed' | 'pr_achieved' | 'badge_earned' | 'goal_achieved' | 'program_started' | 'weight_logged';
          title?: string;
          description?: string | null;
          metadata?: Json | null;
          is_public?: boolean;
          created_at?: string;
        };
      };
      workout_templates: {
        Row: {
          id: string;
          name: string;
          name_en: string | null;
          name_nl: string | null;
          description: string | null;
          category: 'strength' | 'hypertrophy' | 'powerlifting' | 'bodybuilding' | 'crossfit' | 'general';
          difficulty: 'beginner' | 'intermediate' | 'advanced';
          duration_weeks: number | null;
          days_per_week: number;
          is_official: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_en?: string | null;
          name_nl?: string | null;
          description?: string | null;
          category?: 'strength' | 'hypertrophy' | 'powerlifting' | 'bodybuilding' | 'crossfit' | 'general';
          difficulty?: 'beginner' | 'intermediate' | 'advanced';
          duration_weeks?: number | null;
          days_per_week: number;
          is_official?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          name_en?: string | null;
          name_nl?: string | null;
          description?: string | null;
          category?: 'strength' | 'hypertrophy' | 'powerlifting' | 'bodybuilding' | 'crossfit' | 'general';
          difficulty?: 'beginner' | 'intermediate' | 'advanced';
          duration_weeks?: number | null;
          days_per_week?: number;
          is_official?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      template_days: {
        Row: {
          id: string;
          template_id: string;
          name: string;
          day_order: number;
        };
        Insert: {
          id?: string;
          template_id: string;
          name: string;
          day_order: number;
        };
        Update: {
          id?: string;
          template_id?: string;
          name?: string;
          day_order?: number;
        };
      };
      template_exercises: {
        Row: {
          id: string;
          template_day_id: string;
          exercise_id: string;
          order_index: number;
          target_sets: number;
          target_reps_min: number | null;
          target_reps_max: number | null;
          target_rpe: number | null;
          rest_seconds: number | null;
        };
        Insert: {
          id?: string;
          template_day_id: string;
          exercise_id: string;
          order_index: number;
          target_sets: number;
          target_reps_min?: number | null;
          target_reps_max?: number | null;
          target_rpe?: number | null;
          rest_seconds?: number | null;
        };
        Update: {
          id?: string;
          template_day_id?: string;
          exercise_id?: string;
          order_index?: number;
          target_sets?: number;
          target_reps_min?: number | null;
          target_reps_max?: number | null;
          target_rpe?: number | null;
          rest_seconds?: number | null;
        };
      };
      user_settings: {
        Row: {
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
        Insert: {
          id?: string;
          user_id: string;
          notifications_push?: boolean;
          notifications_email?: boolean;
          rest_timer_sound?: boolean;
          haptic_feedback?: boolean;
          auto_rest_timer?: boolean;
          default_rest_seconds?: number;
          plate_calculator_enabled?: boolean;
          bar_weight_kg?: number;
          available_plates_kg?: number[];
          language?: 'tr' | 'en' | 'nl';
          theme?: 'light' | 'dark' | 'system';
          date_format?: 'DD.MM.YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
          time_format?: '24h' | '12h';
          share_workouts_by_default?: boolean;
          share_body_stats_by_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          notifications_push?: boolean;
          notifications_email?: boolean;
          rest_timer_sound?: boolean;
          haptic_feedback?: boolean;
          auto_rest_timer?: boolean;
          default_rest_seconds?: number;
          plate_calculator_enabled?: boolean;
          bar_weight_kg?: number;
          available_plates_kg?: number[];
          language?: 'tr' | 'en' | 'nl';
          theme?: 'light' | 'dark' | 'system';
          date_format?: 'DD.MM.YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
          time_format?: '24h' | '12h';
          share_workouts_by_default?: boolean;
          share_body_stats_by_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {
      calculated_1rm: {
        Row: {
          user_id: string;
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
      };
      weekly_stats: {
        Row: {
          user_id: string;
          week_start: string;
          workouts: number;
          total_volume_kg: number;
          total_sets: number;
          total_duration_min: number;
        };
      };
      muscle_group_volume: {
        Row: {
          user_id: string;
          muscle_group: string;
          week_start: string;
          sets: number;
          volume_kg: number;
        };
      };
    };
    Functions: {
      calculate_1rm: {
        Args: { weight_kg: number; reps: number; formula?: string };
        Returns: number;
      };
      check_and_create_prs: {
        Args: { workout_id: string };
        Returns: undefined;
      };
      update_streaks: {
        Args: { user_id: string };
        Returns: undefined;
      };
      check_and_award_badges: {
        Args: { user_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      exercise_category: 'compound' | 'isolation' | 'machine' | 'cardio' | 'core' | 'mobility';
      equipment_type: 'barbell' | 'dumbbell' | 'kettlebell' | 'cable' | 'machine' | 'bodyweight' | 'bands' | 'smith_machine' | 'plate_loaded' | 'other';
      workout_status: 'planned' | 'in_progress' | 'completed' | 'cancelled';
      set_type: 'normal' | 'warmup' | 'drop' | 'failure' | 'amrap';
      pr_type: 'weight' | 'reps' | 'volume' | '1rm';
      program_schedule_type: 'fixed_days' | 'interval' | 'flexible';
      goal_type: 'body_weight' | 'body_fat' | 'strength' | 'volume' | 'frequency' | 'streak' | 'measurement' | 'custom';
      streak_type: 'workout_days' | 'workout_weeks' | 'no_missed_days';
      badge_category: 'strength' | 'consistency' | 'volume' | 'body' | 'social' | 'special';
      badge_rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
      friend_status: 'pending' | 'accepted' | 'blocked';
      activity_type: 'workout_completed' | 'pr_achieved' | 'badge_earned' | 'goal_achieved' | 'program_started' | 'weight_logged';
      template_category: 'strength' | 'hypertrophy' | 'powerlifting' | 'bodybuilding' | 'crossfit' | 'general';
      difficulty_level: 'beginner' | 'intermediate' | 'advanced';
      progression_type: 'linear' | 'double' | 'wave' | 'rpe_based' | 'none';
      force_type: 'push' | 'pull' | 'static' | 'cardio';
      muscle_group: 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'forearms' | 'abs' | 'obliques' | 'lower_back' | 'glutes' | 'quadriceps' | 'hamstrings' | 'calves' | 'adductors' | 'abductors' | 'traps' | 'rear_delts' | 'lats' | 'cardio' | 'full_body';
      language_code: 'tr' | 'en' | 'nl';
      theme_mode: 'light' | 'dark' | 'system';
      unit_system: 'metric' | 'imperial';
      date_format_type: 'DD.MM.YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
      time_format_type: '24h' | '12h';
      gender_type: 'male' | 'female' | 'other';
      experience_level: 'beginner' | 'intermediate' | 'advanced';
      goal_type_extended: 'strength' | 'hypertrophy' | 'endurance' | 'weight_loss' | 'general';
    };
  };
}