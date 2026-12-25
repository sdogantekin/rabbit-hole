import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { DigStop } from '@/components/dig/DigJourney';
import { DigSteps } from '@/components/dig/DigSteps';
import { Ionicons } from '@/constants/icons';
import { fonts } from '@/constants/theme';
import { t } from '@/lib/localization';

interface DigTopBarProps {
  path: DigStop[];
  color: string;
  onBack: () => void;
  /** Left out on the first page, where there is no trail to show yet. */
  onFinish?: () => void;
}

export function DigTopBar({ path, color, onBack, onFinish }: DigTopBarProps) {
  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={t('dig.backCta')} style={styles.back}>
          <Ionicons name="arrow-back" size={26} color={color} />
        </Pressable>
      </View>
      <DigSteps path={path} color={color} />
      <View style={[styles.side, { alignItems: 'flex-end' }]}>
        {onFinish ? (
          <Pressable onPress={onFinish} accessibilityRole="button" style={styles.finish}>
            <Text style={{ fontFamily: fonts.sansBold, fontSize: 15, color }}>{t('dig.finishCta')}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8 },
  // Equal sides keep the steps in the middle.
  side: { flex: 1 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  finish: { minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' },
});
