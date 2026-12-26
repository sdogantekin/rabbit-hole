import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface HintsState {
  /** The user swiped, pressed a button or dug once, so the swipe hint is done. */
  hasSwiped: boolean;
  /** False until the saved value is read, so the hint never flashes up again. */
  isLoaded: boolean;
  markSwiped: () => void;
}

// Kept on the device only, never sent anywhere.
export const useHintsStore = create<HintsState>()(
  persist(
    (set) => ({
      hasSwiped: false,
      isLoaded: false,
      markSwiped: () => set({ hasSwiped: true }),
    }),
    {
      name: 'hints-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hasSwiped }) => ({ hasSwiped }),
      onRehydrateStorage: () => () => useHintsStore.setState({ isLoaded: true }),
    },
  ),
);
