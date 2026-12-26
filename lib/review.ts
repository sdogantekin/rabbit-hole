import * as StoreReview from 'expo-store-review';

import { canRequestReview } from '@/lib/review-rules';
import { useBadgeCelebrationStore } from '@/lib/store/badge-celebration-store';
import { useLevelUpStore } from '@/lib/store/level-up-store';
import { useReviewStore } from '@/lib/store/review-store';

// The screen the user goes back to should be there first.
const DELAY_MS = 800;

// Call after a good moment. Asks for Google's own rating window if enough time and use have passed.
// Google decides whether it really appears and never tells.
export function requestReviewSoon() {
  setTimeout(() => {
    const { openDays, swipes, lastRequestAt, hadError, markRequested } = useReviewStore.getState();
    const isCelebrating =
      useBadgeCelebrationStore.getState().pendingBadgeIds.length > 0 || useLevelUpStore.getState().newLevel !== null;
    if (!canRequestReview({ openDays, swipes, lastRequestAt, hadError, isCelebrating }, Date.now())) return;
    markRequested();
    StoreReview.requestReview().catch((error) => console.warn('[review] request failed', error));
  }, DELAY_MS);
}
