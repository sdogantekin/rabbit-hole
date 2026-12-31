import { useRef, useState } from 'react';

import { useHintsStore } from '@/lib/store/hints-store';
import { useProfileQuery } from '@/lib/supabase/queries/profile';

/** Asks once per user whether friends may see their name. Spread `sheetProps` on a LeaderboardNameSheet. */
export function useLeaderboardNameAsk(userId: string | undefined) {
  const { data: profile } = useProfileQuery(userId);
  const [visible, setVisible] = useState(false);
  const next = useRef<(() => void) | undefined>(undefined);

  /** Runs `then` after the answer, or right away when there is nothing to ask. */
  const askName = (then?: () => void) => {
    const { isLoaded, nameAskedUserIds } = useHintsStore.getState();
    if (!userId || !profile || profile.leaderboard_opt_in || !isLoaded || nameAskedUserIds.includes(userId)) {
      then?.();
      return;
    }
    next.current = then;
    setVisible(true);
  };

  const handleDone = () => {
    if (userId) useHintsStore.getState().markNameAsked(userId);
    setVisible(false);
    next.current?.();
    next.current = undefined;
  };

  return { askName, sheetProps: { visible, userId, name: profile?.display_name ?? '', onDone: handleDone } };
}
