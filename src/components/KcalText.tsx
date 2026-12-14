import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies } from '@/theme/tokens';

interface KcalTextProps {
  value: number;
  signed?: boolean;
  semantic?: boolean;
  showUnit?: boolean;
  size?: number;
  unitSize?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function formatKcal(value: number, signed = false): string {
  const rounded = Math.round(value);
  const absStr = Math.abs(rounded).toLocaleString('en-US');
  if (rounded < 0) return `-${absStr}`;
  if (signed && rounded > 0) return `+${absStr}`;
  return absStr;
}

export function KcalText({
  value,
  signed = false,
  semantic = false,
  showUnit = true,
  size = 18,
  unitSize,
  color,
  style,
  textStyle,
}: KcalTextProps) {
  const { colors } = useAppTheme();

  const resolvedColor =
    color ??
    (semantic
      ? value < 0
        ? colors.deficit
        : value > 0
          ? colors.surplus
          : colors.ink
      : colors.ink);

  const uSize = unitSize ?? Math.max(11, Math.round(size * 0.68));

  return (
    <View style={[styles.row, style]}>
      <Text
        style={[
          styles.number,
          { fontSize: size, color: resolvedColor },
          textStyle,
        ]}>
        {formatKcal(value, signed)}
      </Text>
      {showUnit ? (
        <Text
          style={[
            styles.unit,
            { fontSize: uSize, color: resolvedColor },
          ]}>
          {' '}kcal
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  number: {
    fontFamily: fontFamilies.number,
    includeFontPadding: false,
  },
  unit: {
    fontFamily: fontFamilies.numberBold,
    includeFontPadding: false,
  },
});
