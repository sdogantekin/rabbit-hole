import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DISPLAY_NAME_MAX_LENGTH, DISPLAY_NAME_MIN_LENGTH } from '@/constants/display-name';
import { colors, fonts } from '@/constants/theme';
import { t } from '@/lib/localization';
import { useUpdateProfileMutation } from '@/lib/supabase/queries/profile';

interface LeaderboardNameSheetProps {
  visible: boolean;
  userId: string | undefined;
  /** The current profile name. The first one often comes from the email address, so it can be changed here. */
  name: string;
  /** Called after either answer. Closing the sheet counts as "Not now". */
  onDone: () => void;
}

export function LeaderboardNameSheet({ visible, userId, name, onDone }: LeaderboardNameSheetProps) {
  const insets = useSafeAreaInsets();
  const updateProfile = useUpdateProfileMutation(userId);
  // Null until the user types.
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? name;
  const trimmed = value.trim();

  const handleShow = () => {
    updateProfile.mutate({ leaderboard_opt_in: true, display_name: trimmed }, { onSuccess: onDone });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDone}>
      <Pressable style={styles.backdrop} onPress={onDone}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable
            style={[styles.sheet, { paddingBottom: styles.sheet.paddingBottom + insets.bottom }]}
            onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />
            <Text style={styles.title}>{t('quiz.nameSheet.title')}</Text>
            <Text style={styles.body}>{t('quiz.nameSheet.body')}</Text>
            <TextInput
              value={value}
              onChangeText={setDraft}
              accessibilityLabel={t('profile.editName.title')}
              placeholder={t('profile.editName.placeholder')}
              placeholderTextColor={colors.inkFaint}
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              style={styles.input}
            />
            {trimmed.length < DISPLAY_NAME_MIN_LENGTH ? (
              <Text style={styles.errorText}>{t('profile.editName.tooShort')}</Text>
            ) : updateProfile.isError ? (
              <Text style={styles.errorText}>{t('quiz.nameSheet.error')}</Text>
            ) : null}
            <Pressable
              onPress={handleShow}
              disabled={trimmed.length < DISPLAY_NAME_MIN_LENGTH || updateProfile.isPending}
              style={[styles.button, { backgroundColor: colors.accentStrong }]}>
              <Text style={[styles.buttonText, { color: '#fff' }]}>{t('quiz.nameSheet.showCta')}</Text>
            </Pressable>
            <Pressable onPress={onDone} style={[styles.button, { backgroundColor: colors.neutralWash }]}>
              <Text style={styles.buttonText}>{t('quiz.nameSheet.notNowCta')}</Text>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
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
    gap: 14,
  },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center' as const },
  title: { fontFamily: fonts.serif, fontSize: 18, color: colors.ink, textAlign: 'center' as const },
  body: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, color: colors.inkMuted, textAlign: 'center' as const },
  input: {
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: colors.neutralWash,
    borderRadius: 14,
    padding: 14,
  },
  errorText: { fontFamily: fonts.sans, fontSize: 12, color: colors.negative },
  button: { padding: 14, borderRadius: 14 },
  buttonText: { fontFamily: fonts.sansSemiBold, fontSize: 14.5, color: colors.ink, textAlign: 'center' as const },
};
