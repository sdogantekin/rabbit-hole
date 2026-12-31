import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface HintsState {
  /** The user swiped, pressed a button or dug once, so the swipe hint is done. */
  hasSwiped: boolean;
  /** False until the saved value is read, so the hint never flashes up again. */
  isLoaded: boolean;
  /** Users who were asked whether friends may see their name, or set it themselves. */
  nameAskedUserIds: string[];
  markSwiped: () => void;
  markNameAsked: (userId: string) => void;
}

// Kept on the device only, never sent anywhere.
export const useHintsStore = create<HintsState>()(
  persist(
    (set) => ({
      hasSwiped: false,
      isLoaded: false,
      nameAskedUserIds: [],
      markSwiped: () => set({ hasSwiped: true }),
      markNameAsked: (userId) =>
        set((state) =>
          state.nameAskedUserIds.includes(userId) ? state : { nameAskedUserIds: [...state.nameAskedUserIds, userId] },
        ),
    }),
    {
      name: 'hints-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hasSwiped, nameAskedUserIds }) => ({ hasSwiped, nameAskedUserIds }),
      onRehydrateStorage: () => () => useHintsStore.setState({ isLoaded: true }),
    },
  ),
);
