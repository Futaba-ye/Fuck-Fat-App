import React from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { springs, triggerHaptic, useMotionEnabled } from './springs';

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
  const { enabled, bouncySpring } = useMotionEnabled();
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
        if (!disabled && enabled) {
          scale.set(withSpring(scaleTo, springs.snappy));
          if (tiltDeg) {
            rotate.set(withSpring(tiltDeg, springs.snappy));
          }
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (enabled) {
          scale.set(withSpring(1, bouncySpring));
          if (tiltDeg) {
            rotate.set(withSpring(0, bouncySpring));
          }
        } else {
          scale.set(1);
          rotate.set(0);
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
