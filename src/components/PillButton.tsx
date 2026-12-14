import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Bouncy } from '@/motion/Bouncy';
import { useAppTheme } from '@/theme/ThemeProvider';
import { radii } from '@/theme/tokens';

interface PillButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'soft' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}

export function PillButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  style,
  fullWidth = false,
}: PillButtonProps) {
  const { colors } = useAppTheme();

  const bg =
    variant === 'primary'
      ? colors.accent
      : variant === 'soft'
        ? colors.accentSoft
        : variant === 'danger'
          ? colors.surplusSoft
          : colors.card;

  const textColor = variant === 'danger' ? colors.danger : colors.ink;
  const padV = size === 'sm' ? 7 : size === 'lg' ? 14 : 10;
  const padH = size === 'sm' ? 13 : size === 'lg' ? 22 : 16;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 16 : 14;
  const radius = size === 'lg' ? 16 : radii.pill;

  return (
    <Bouncy
      onPress={onPress}
      disabled={disabled || loading}
      haptic={variant === 'primary' ? 'medium' : 'light'}
      containerStyle={[fullWidth && styles.fullWidth, style]}
      style={fullWidth && styles.fullWidth}>
      <View style={[styles.wrap, fullWidth && styles.fullWidth]}>
        <View
          pointerEvents="none"
          style={[
            styles.shadow,
            {
              borderRadius: radius,
              backgroundColor: colors.shadow,
              opacity: disabled ? 0.35 : 1,
            },
          ]}
        />
        <View
          style={[
            styles.btn,
            {
              backgroundColor: bg,
              borderColor: colors.border,
              borderRadius: radius,
              paddingVertical: padV,
              paddingHorizontal: padH,
              opacity: disabled ? 0.55 : 1,
            },
          ]}>
          {loading ? (
            <ActivityIndicator size="small" color={textColor} />
          ) : (
            <>
              {icon ? <View style={styles.icon}>{icon}</View> : null}
              <Text style={[styles.label, { color: textColor, fontSize }]}>{label}</Text>
            </>
          )}
        </View>
      </View>
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    width: '100%',
  },
  wrap: {
    position: 'relative',
    paddingRight: 2,
    paddingBottom: 3,
  },
  shadow: {
    position: 'absolute',
    top: 3,
    left: 2,
    right: 0,
    bottom: 0,
  },
  btn: {
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 6,
  },
  label: {
    fontWeight: '700',
  },
});
