import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface ReviewStoreState {
  /** Different days the app was opened on, and the latest of them. */
  openDays: number;
  lastOpenDay: string | null;
  swipes: number;
  lastRequestAt: number | null;
  /** This session only. */
  hadError: boolean;
  markOpened: () => void;
  markSwiped: () => void;
  markRequested: () => void;
  markError: () => void;
}

// Decides when to ask for a rating (lib/review.ts). Kept on the device only, never sent anywhere.
export const useReviewStore = create<ReviewStoreState>()(
  persist(
    (set) => ({
      openDays: 0,
      lastOpenDay: null,
      swipes: 0,
      lastRequestAt: null,
      hadError: false,
      markOpened: () => {
        const today = new Date().toDateString();
        set((state) => (state.lastOpenDay === today ? state : { openDays: state.openDays + 1, lastOpenDay: today }));
      },
      markSwiped: () => set((state) => ({ swipes: state.swipes + 1 })),
      markRequested: () => set({ lastRequestAt: Date.now() }),
      markError: () => set({ hadError: true }),
    }),
    {
      name: 'review-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ openDays, lastOpenDay, swipes, lastRequestAt }) => ({ openDays, lastOpenDay, swipes, lastRequestAt }),
      // Only now: counting today before the saved days are read would be overwritten by them.
      onRehydrateStorage: () => (state) => state?.markOpened(),
    },
  ),
);
