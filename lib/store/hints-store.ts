import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface HintsState {
  hasSwiped: boolean;
  /** The user acted on a card that explained Dig. */
  hasSeenDig: boolean;
  /** False until the saved values are read, so a hint never flashes up again. */
  isLoaded: boolean;
  markSwiped: (sawDig: boolean) => void;
}

// Which first-use hints the user is done with. Kept on the device only, never sent anywhere.
export const useHintsStore = create<HintsState>()(
  persist(
    (set) => ({
      hasSwiped: false,
      hasSeenDig: false,
      isLoaded: false,
      markSwiped: (sawDig) => set((state) => ({ hasSwiped: true, hasSeenDig: state.hasSeenDig || sawDig })),
    }),
    {
      name: 'hints-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hasSwiped, hasSeenDig }) => ({ hasSwiped, hasSeenDig }),
      onRehydrateStorage: () => () => useHintsStore.setState({ isLoaded: true }),
    },
  ),
);
