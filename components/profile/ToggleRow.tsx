import { Pressable, Text, View } from 'react-native';

import { colors, fonts } from '@/constants/theme';

interface ToggleRowProps {
  label: string;
  body: string;
  value: boolean;
  onToggle: () => void;
  showBorder?: boolean;
}

export function ToggleRow({ label, body, value, onToggle, showBorder }: ToggleRowProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderBottomWidth: showBorder ? 1 : 0,
        borderBottomColor: colors.neutralWash,
      }}
    >
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.ink }}>{label}</Text>
        <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.inkMuted, marginTop: 2 }}>{body}</Text>
      </View>
      <Pressable
        onPress={onToggle}
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked: value }}
        style={{
          width: 44,
          height: 26,
          borderRadius: 100,
          backgroundColor: value ? colors.accent : colors.neutralWashStrong,
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: '#fff',
            marginLeft: value ? 20 : 2,
          }}
        />
      </Pressable>
    </View>
  );
}
