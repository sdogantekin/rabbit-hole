import { Pressable, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';

interface QuizListStatusProps {
  isError: boolean;
  isFetching: boolean;
  message: string;
  onRetry: () => void;
}

// Shown above a quiz list that failed to load, so the section never just disappears.
export function QuizListStatus({ isError, isFetching, message, onRetry }: QuizListStatusProps) {
  if (!isError) return null;
  return (
    <View style={styles.row}>
      <Text style={styles.message}>{message}</Text>
      <Pressable onPress={onRetry} disabled={isFetching} hitSlop={8}>
        <Text style={styles.retry}>{isFetching ? t('quiz.listLoading') : t('quiz.retryCta')}</Text>
      </Pressable>
    </View>
  );
}

const styles = {
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 10,
    padding: 14,
    marginBottom: 8,
    borderRadius: 14,
    backgroundColor: colors.neutralWash,
  },
  message: { flex: 1, fontFamily: fonts.sans, fontSize: 13, color: colors.inkSecondary },
  retry: { fontFamily: fonts.sansSemiBold, fontSize: 13, color: colors.accentStrong },
};
