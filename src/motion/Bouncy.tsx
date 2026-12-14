import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { reducedTiming, springs, triggerHaptic, useEffectiveMotion } from './springs';
import { useSettingsStore } from '@/stores/settingsStore';

interface BouncyProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  tiltDeg?: number;
  haptic?: 'light' | 'medium' | 'success' | 'none';
}

export function Bouncy({
  children,
  style,
  containerStyle,
  scaleTo = 0.93,
  tiltDeg = 0,
  haptic = 'light',
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  ...rest
}: BouncyProps) {
  const motionPref = useSettingsStore((s) => s.motionIntensity);
  const { isReduced, bouncySpring } = useEffectiveMotion(motionPref);
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));

  return (
    <Pressable
      disabled={disabled}
      style={containerStyle}
      onPressIn={(e) => {
        if (!disabled) {
          scale.set(
            isReduced
              ? withTiming(0.97, reducedTiming)
              : withSpring(scaleTo, springs.snappy)
          );
          if (tiltDeg && !isReduced) {
            rotate.set(withSpring(tiltDeg, springs.snappy));
          }
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(
          isReduced ? withTiming(1, reducedTiming) : withSpring(1, bouncySpring)
        );
        if (tiltDeg && !isReduced) {
          rotate.set(withSpring(0, bouncySpring));
        }
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (!disabled && haptic !== 'none') {
          triggerHaptic(haptic);
        }
        onPress?.(e);
      }}
      {...rest}>
      <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}
