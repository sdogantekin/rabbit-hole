import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface OnboardingState {
  selectedCategorySlugs: string[];
  // A shared quiz link opened without a session: held through onboarding, then opened.
  pendingSharedQuizId: string | null;
  // The same for a shared Dig trail: the article it starts from.
  pendingDigId: number | null;
  setSelectedCategorySlugs: (slugs: string[]) => void;
  setPendingSharedQuizId: (id: string | null) => void;
  setPendingDigId: (pageId: number | null) => void;
  reset: () => void;
}

// Holds interest selection locally until an account exists to save it against, and
// survives an app relaunch mid-onboarding so a user doesn't lose their picks.
export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      selectedCategorySlugs: [],
      pendingSharedQuizId: null,
      pendingDigId: null,
      setSelectedCategorySlugs: (slugs) => set({ selectedCategorySlugs: slugs }),
      // The link opened last wins.
      setPendingSharedQuizId: (id) => set(id ? { pendingSharedQuizId: id, pendingDigId: null } : { pendingSharedQuizId: null }),
      setPendingDigId: (pageId) => set(pageId ? { pendingDigId: pageId, pendingSharedQuizId: null } : { pendingDigId: null }),
      reset: () => set({ selectedCategorySlugs: [], pendingSharedQuizId: null, pendingDigId: null }),
    }),
    {
      name: 'onboarding-store',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

// Every way out of onboarding goes through this so a pending shared link isn't dropped.
export function usePostOnboardingHref() {
  const pendingSharedQuizId = useOnboardingStore((state) => state.pendingSharedQuizId);
  const pendingDigId = useOnboardingStore((state) => state.pendingDigId);
  if (pendingSharedQuizId) return `/shared-quiz/${pendingSharedQuizId}` as const;
  if (pendingDigId) return `/dig/${pendingDigId}` as const;
  return '/(tabs)/feed' as const;
}
