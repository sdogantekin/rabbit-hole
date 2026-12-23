import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppState } from 'react-native';

// Refetches the given queries each time the screen comes into view, and when the app returns
// from the background while the screen is showing. Tabs stay mounted, so without this their
// lists only ever load once. Keys are matched by prefix.
export function useRefreshOnReturn(...queryNames: string[]) {
  const queryClient = useQueryClient();
  const names = queryNames.join(',');

  useFocusEffect(
    useCallback(() => {
      const refresh = () => {
        for (const name of names.split(',')) {
          // Joins a request already under way (e.g. the first load) instead of restarting it.
          queryClient.refetchQueries({ queryKey: [name], type: 'active' }, { cancelRefetch: false });
        }
      };
      refresh();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      return () => subscription.remove();
    }, [queryClient, names]),
  );
}
