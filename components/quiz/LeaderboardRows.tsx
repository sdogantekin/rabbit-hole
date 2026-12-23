import { Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import type { LeaderboardRow } from '@/lib/supabase/queries/shared-quiz';

interface LeaderboardRowsProps {
  rows: LeaderboardRow[];
}

export function LeaderboardRows({ rows }: LeaderboardRowsProps) {
  return (
    <View style={{ gap: 8 }}>
      {rows.map((row, index) => (
        <View key={row.playerUserId} style={[styles.row, row.isYou ? { backgroundColor: colors.badgeEarnedBg } : null]}>
          <Text style={[styles.rank, row.isYou ? { color: colors.ink } : null]}>{index + 1}</Text>
          <Text style={[styles.name, row.isYou ? styles.nameBold : null]}>
            {row.isYou ? t('quiz.youLabel') : (row.displayName ?? t('quiz.anonymousPlayerLabel'))}
          </Text>
          <Text style={styles.score}>
            {row.score}/{row.totalQuestions}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = {
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },
  rank: { width: 20, fontFamily: fonts.sansSemiBold, fontSize: 13, color: colors.inkMuted },
  name: { flex: 1, fontFamily: fonts.sans, fontSize: 14, color: colors.ink },
  nameBold: { fontFamily: fonts.sansBold },
  score: { fontFamily: fonts.sansBold, fontSize: 14, color: colors.ink },
};
