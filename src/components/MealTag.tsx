import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontSizes, radii } from '@/theme/tokens';

export type TagTone = 'primary' | 'soft' | 'warm';

interface MealTagProps {
  label: string;
  tone?: TagTone;
  style?: StyleProp<ViewStyle>;
}

export function MealTag({ label, tone = 'primary', style }: MealTagProps) {
  const { colors } = useAppTheme();

  const bg =
    tone === 'primary'
      ? colors.accent
      : tone === 'warm'
        ? colors.accentWarm
        : colors.accentSoft;

  return (
    <View style={[styles.pill, { backgroundColor: bg }, style]}>
      <Text style={[styles.text, { color: colors.ink }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
  },
  text: {
    fontSize: fontSizes.tag,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
