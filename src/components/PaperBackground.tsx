import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Line, Pattern, Rect } from 'react-native-svg';
import { useAppTheme } from '@/theme/ThemeProvider';

export type PaperVariant = 'lined' | 'grid' | 'dotted' | 'plain';

interface PaperBackgroundProps {
  variant?: PaperVariant;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function PaperBackground({
  variant = 'lined',
  style,
  children,
}: PaperBackgroundProps) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.paper }, style]}>
      {variant !== 'plain' ? (
        <Svg
          width="100%"
          height="100%"
          style={StyleSheet.absoluteFill}
          pointerEvents="none">
          <Defs>
            {variant === 'lined' ? (
              <Pattern id="paper-lined" width="32" height="28" patternUnits="userSpaceOnUse">
                <Line
                  x1="0"
                  y1="27"
                  x2="32"
                  y2="27"
                  stroke={colors.paperLine}
                  strokeWidth={1.1}
                />
              </Pattern>
            ) : variant === 'grid' ? (
              <Pattern id="paper-grid" width="26" height="26" patternUnits="userSpaceOnUse">
                <Line x1="0" y1="25.5" x2="26" y2="25.5" stroke={colors.paperLine} strokeWidth={1} />
                <Line x1="25.5" y1="0" x2="25.5" y2="26" stroke={colors.paperLine} strokeWidth={1} />
              </Pattern>
            ) : (
              <Pattern id="paper-dotted" width="22" height="22" patternUnits="userSpaceOnUse">
                <Circle cx="11" cy="11" r="1.7" fill={colors.paperLine} />
              </Pattern>
            )}
          </Defs>
          <Rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill={`url(#paper-${variant})`}
          />
        </Svg>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
