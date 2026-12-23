import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LeaderboardRows } from '@/components/quiz/LeaderboardRows';
import { QuizListStatus } from '@/components/quiz/QuizListStatus';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import { useLeaderboardQuery } from '@/lib/supabase/queries/shared-quiz';

interface LeaderboardSheetProps {
  visible: boolean;
  sharedQuizId: string | undefined;
  currentUserId: string | undefined;
  title: string;
  onClose: () => void;
}

export function LeaderboardSheet({ visible, sharedQuizId, currentUserId, title, onClose }: LeaderboardSheetProps) {
  const insets = useSafeAreaInsets();
  const {
    data: rows = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useLeaderboardQuery(visible ? sharedQuizId : undefined, currentUserId);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        {/* On 3-button Android navigation the system bar isn't part of the OS-reserved
            layout space RN sees by default, so without this the close button rendered
            behind it, unreachable. */}
        <Pressable
          style={[styles.sheet, { paddingBottom: styles.sheet.paddingBottom + insets.bottom }]}
          onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>

          <QuizListStatus isError={isError} isFetching={isFetching} message={t('quiz.scoresError')} onRetry={refetch} />
          {isLoading ? (
            <Text style={styles.loadingText}>{t('quiz.leaderboardLoading')}</Text>
          ) : (
            <LeaderboardRows rows={rows} />
          )}

          <Pressable onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>{t('quiz.closeCta')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = {
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' as const },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 40,
    gap: 16,
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center' as const },
  title: { fontFamily: fonts.serif, fontSize: 18, color: colors.ink, textAlign: 'center' as const },
  loadingText: { fontFamily: fonts.sans, fontSize: 13, color: colors.inkMuted, textAlign: 'center' as const },
  closeButton: { padding: 14, borderRadius: 14, backgroundColor: colors.neutralWash, alignItems: 'center' as const },
  closeButtonText: { fontFamily: fonts.sansSemiBold, fontSize: 14.5, color: colors.ink },
};
