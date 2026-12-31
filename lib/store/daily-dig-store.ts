import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { DailyDigTime } from '@/constants/daily-dig';

export interface DailyDig {
  pageId: number;
  /** The door whose sentence is in the notification; it comes first when the card opens. */
  doorId: number;
  title: string;
  hook: string;
}

export interface PlannedDig extends DailyDig {
  /** Epoch milliseconds. */
  fireAt: number;
}

interface DailyDigState {
  isEnabled: boolean;
  time: DailyDigTime;
  /** Answered our own question, or used the setting. Never asked again. */
  isAsked: boolean;
  plan: PlannedDig[];
  /** The day the plan was made on. Once a day is enough. */
  plannedOn: string | null;
  /** Cards that were sent. They are not sent again. */
  sentPageIds: number[];
  /** The last notification that was opened by a tap. */
  openedId: string | null;
  /** This session only. */
  isLoaded: boolean;
  isPromptOpen: boolean;
}

const initialState: DailyDigState = {
  isEnabled: false,
  time: 'evening',
  isAsked: false,
  plan: [],
  plannedOn: null,
  sentPageIds: [],
  openedId: null,
  isLoaded: false,
  isPromptOpen: false,
};

// Kept on the device only, never sent anywhere. lib/daily-dig.ts makes and cancels the plan.
export const useDailyDigStore = create<DailyDigState>()(
  persist(() => initialState, {
    name: 'daily-dig-store',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ isLoaded, isPromptOpen, ...saved }) => saved,
    onRehydrateStorage: () => () => useDailyDigStore.setState({ isLoaded: true }),
  }),
);

/** For a deleted account: the next user of this phone starts fresh. */
export function resetDailyDigStore() {
  useDailyDigStore.setState({ ...initialState, isLoaded: true });
}
