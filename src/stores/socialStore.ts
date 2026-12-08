// ============================================
// SOCIAL STORE (Zustand)
// Friends, activity feed, leaderboards
// ============================================

import { create } from 'zustand';
import { db } from '../lib/supabase';
import type { Friend, ActivityFeed, UserProfile } from '../types';

interface SocialState {
  friends: (Friend & { friend: UserProfile })[];
  friendRequests: (Friend & { requester: UserProfile })[];
  sentRequests: Friend[];
  activityFeed: (ActivityFeed & { user: UserProfile })[];
  followingFeed: (ActivityFeed & { user: UserProfile })[];
  loading: boolean;
  error: string | null;

  // Actions
  fetchFriends: () => Promise<void>;
  fetchFriendRequests: () => Promise<void>;
  fetchSentRequests: () => Promise<void>;
  fetchActivityFeed: (limit?: number) => Promise<void>;
  fetchFollowingFeed: (limit?: number) => Promise<void>;
  searchUsers: (query: string) => Promise<(UserProfile & { isFriend: boolean; requestSent: boolean })[]>;
  sendFriendRequest: (friendId: string) => Promise<void>;
  acceptFriendRequest: (requestId: string) => Promise<void>;
  declineFriendRequest: (requestId: string) => Promise<void>;
  removeFriend: (friendId: string) => Promise<void>;
  blockUser: (userId: string) => Promise<void>;
  shareWorkout: (workoutId: string) => Promise<void>;
  shareProgram: (programId: string) => Promise<void>;
  copyProgram: (programId: string) => Promise<void>;
  getLeaderboard: (type: 'volume' | 'workouts' | 'streak', period: 'weekly' | 'monthly' | 'alltime') => Promise<Array<{ user: UserProfile; value: number; rank: number }>>;
}

export const useSocialStore = create<SocialState>((set, get) => ({
  friends: [],
  friendRequests: [],
  sentRequests: [],
  activityFeed: [],
  followingFeed: [],
  loading: false,
  error: null,

  fetchFriends: async () => {
    set({ loading: true, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.friends.list(user.id);
      if (error) throw error;
      set({ friends: data || [], loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  fetchFriendRequests: async () => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.friends.requests(user.id);
      if (error) throw error;
      set({ friendRequests: data || [] });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  fetchSentRequests: async () => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.friends.sentRequests(user.id);
      if (error) throw error;
      set({ sentRequests: data || [] });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  fetchActivityFeed: async (limit = 50) => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.activity.list(user.id, limit);
      if (error) throw error;
      set({ activityFeed: data || [] });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  fetchFollowingFeed: async (limit = 50) => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const friendIds = get().friends.map((f) => f.friend_id);
      if (friendIds.length === 0) {
        set({ followingFeed: [] });
        return;
      }

      const { data, error } = await db.activity.feed(friendIds, limit);
      if (error) throw error;
      set({ followingFeed: data || [] });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  searchUsers: async (query) => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.friends.search(query);
      if (error) throw error;

      const friends = get().friends.map((f) => f.friend_id);
      const sentRequests = get().sentRequests.map((r) => r.friend_id);

      return (data || []).map((profile) => ({
        ...profile,
        role: 'user' as const,
        status: 'active' as const,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        isFriend: friends.includes(profile.id),
        requestSent: sentRequests.includes(profile.id),
      })) as (UserProfile & { isFriend: boolean; requestSent: boolean })[];
    } catch (error) {
      set({ error: (error as Error).message });
      return [];
    }
  },

  sendFriendRequest: async (friendId) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    try {
      const { error } = await db.friends.sendRequest(user.id, friendId);
      if (error) throw error;

      set((state) => ({
        sentRequests: [...state.sentRequests, { id: '', user_id: user.id, friend_id: friendId, status: 'pending', created_at: new Date().toISOString() }],
      }));
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  acceptFriendRequest: async (requestId) => {
    try {
      const { error } = await db.friends.accept(requestId);
      if (error) throw error;

      set((state) => ({
        friendRequests: state.friendRequests.filter((r) => r.id !== requestId),
        // The friend will be added via realtime or refetch
      }));
      get().fetchFriends();
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  declineFriendRequest: async (requestId) => {
    try {
      const { error } = await db.friends.reject(requestId);
      if (error) throw error;

      set((state) => ({
        friendRequests: state.friendRequests.filter((r) => r.id !== requestId),
      }));
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  removeFriend: async (friendId) => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      // Find the friend relationship
      const friend = get().friends.find((f) => f.friend_id === friendId);
      if (friend) {
        const { error } = await db.friends.remove(friend.id);
        if (error) throw error;
      }

      set((state) => ({
        friends: state.friends.filter((f) => f.friend_id !== friendId),
      }));
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  blockUser: async (userId) => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      // This would need a block function in db
      console.log('Blocking user:', userId);
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  shareWorkout: async (workoutId) => {
    // Create activity feed entry for sharing
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    try {
      // This would create an activity feed entry with is_public = true
      console.log('Sharing workout:', workoutId);
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  shareProgram: async (programId) => {
    console.log('Sharing program:', programId);
  },

  copyProgram: async (programId) => {
    console.log('Copying program:', programId);
  },

  getLeaderboard: async (type, period) => {
    // This would need a leaderboard function in the database
    console.log('Getting leaderboard:', type, period);
    return [];
  },
}));

import { useAuthStore } from './authStore';