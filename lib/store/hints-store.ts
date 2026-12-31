import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { MyQuiz } from '@/lib/supabase/queries/my-quizzes';

interface HintsState {
  /** The user swiped, pressed a button or dug once, so the swipe hint is done. */
  hasSwiped: boolean;
  /** False until the saved value is read, so the hint never flashes up again. */
  isLoaded: boolean;
  /** Users who were asked whether friends may see their name, or set it themselves. */
  nameAskedUserIds: string[];
  /** Per user: the "first quiz is ready" message was shown, and then the Quiz tab was opened. */
  firstQuizHint: Record<string, 'shown' | 'opened'>;
  /**
   * Per user: how many friends had played each shared quiz when it was last looked at, by shared
   * quiz id. No entry for a user means nothing is known yet, so nothing counts as new.
   */
  seenQuizPlays: Record<string, Record<string, number>>;
  markSwiped: () => void;
  markNameAsked: (userId: string) => void;
  markFirstQuizHintShown: (userId: string) => void;
  markQuizTabOpened: (userId: string) => void;
  syncQuizPlays: (userId: string, quizzes: MyQuiz[]) => void;
  markQuizPlaysSeen: (userId: string, sharedQuizId: string, count: number) => void;
}

// Kept on the device only, never sent anywhere.
export const useHintsStore = create<HintsState>()(
  persist(
    (set) => ({
      hasSwiped: false,
      isLoaded: false,
      nameAskedUserIds: [],
      firstQuizHint: {},
      seenQuizPlays: {},
      markSwiped: () => set({ hasSwiped: true }),
      markNameAsked: (userId) =>
        set((state) =>
          state.nameAskedUserIds.includes(userId) ? state : { nameAskedUserIds: [...state.nameAskedUserIds, userId] },
        ),
      markFirstQuizHintShown: (userId) =>
        set((state) => ({ firstQuizHint: { ...state.firstQuizHint, [userId]: 'shown' } })),
      // Before the message there is no dot to take away.
      markQuizTabOpened: (userId) =>
        set((state) =>
          state.firstQuizHint[userId] === 'shown'
            ? { firstQuizHint: { ...state.firstQuizHint, [userId]: 'opened' } }
            : state,
        ),
      syncQuizPlays: (userId, quizzes) =>
        set((state) => {
          const seen = state.seenQuizPlays[userId];
          const next = { ...seen };
          for (const { sharedQuizId, friendPlayCount } of quizzes) {
            if (!sharedQuizId) continue;
            // The first time, everything there is counts as seen. Later a count only goes down here,
            // when a player deleted their account; otherwise the next player would go unnoticed.
            if (!seen || friendPlayCount < (seen[sharedQuizId] ?? 0)) next[sharedQuizId] = friendPlayCount;
          }
          return { seenQuizPlays: { ...state.seenQuizPlays, [userId]: next } };
        }),
      markQuizPlaysSeen: (userId, sharedQuizId, count) =>
        set((state) => {
          const seen = state.seenQuizPlays[userId];
          if (!seen || seen[sharedQuizId] === count) return state;
          return { seenQuizPlays: { ...state.seenQuizPlays, [userId]: { ...seen, [sharedQuizId]: count } } };
        }),
    }),
    {
      name: 'hints-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hasSwiped, nameAskedUserIds, firstQuizHint, seenQuizPlays }) => ({
        hasSwiped,
        nameAskedUserIds,
        firstQuizHint,
        seenQuizPlays,
      }),
      onRehydrateStorage: () => () => useHintsStore.setState({ isLoaded: true }),
    },
  ),
);
