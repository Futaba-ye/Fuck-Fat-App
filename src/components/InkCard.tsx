import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { radii } from '@/theme/tokens';

interface InkCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  radius?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  backgroundColor?: string;
}

export function InkCard({
  children,
  style,
  contentStyle,
  radius = radii.lg,
  shadowOffsetX = 3,
  shadowOffsetY = 4,
  backgroundColor,
}: InkCardProps) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.outer, { paddingRight: shadowOffsetX, paddingBottom: shadowOffsetY }, style]}>
      {/* Crisp solid comic offset drop shadow (identical on iOS, Android, and Web) */}
      <View
        pointerEvents="none"
        style={[
          styles.shadow,
          {
            top: shadowOffsetY,
            left: shadowOffsetX,
            borderRadius: radius,
            backgroundColor: colors.shadow,
          },
        ]}
      />
      <View
        style={[
          styles.card,
          {
            borderRadius: radius,
            backgroundColor: backgroundColor ?? colors.card,
            borderColor: colors.border,
          },
          contentStyle,
        ]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
  },
  shadow: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
  card: {
    borderWidth: 2,
    padding: 16,
    overflow: 'hidden',
  },
});
