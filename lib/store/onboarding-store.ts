import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface OnboardingState {
  selectedCategorySlugs: string[];
  // A shared quiz link opened without a session: held through onboarding, then opened.
  pendingSharedQuizId: string | null;
  setSelectedCategorySlugs: (slugs: string[]) => void;
  setPendingSharedQuizId: (id: string | null) => void;
  reset: () => void;
}

// Holds interest selection locally until an account exists to save it against, and
// survives an app relaunch mid-onboarding so a user doesn't lose their picks.
export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      selectedCategorySlugs: [],
      pendingSharedQuizId: null,
      setSelectedCategorySlugs: (slugs) => set({ selectedCategorySlugs: slugs }),
      setPendingSharedQuizId: (id) => set({ pendingSharedQuizId: id }),
      reset: () => set({ selectedCategorySlugs: [], pendingSharedQuizId: null }),
    }),
    {
      name: 'onboarding-store',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

// Every way out of onboarding goes through this so a pending shared quiz isn't dropped.
export function getPostOnboardingHref(pendingSharedQuizId: string | null) {
  return pendingSharedQuizId
    ? (`/shared-quiz/${pendingSharedQuizId}` as const)
    : ('/(tabs)/feed' as const);
}
