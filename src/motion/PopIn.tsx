import React, { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useIsFocused } from 'expo-router';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useMotionEnabled } from './springs';

interface PopInProps {
  children: React.ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  fromScale?: number;
  offsetY?: number;
  replayOnFocus?: boolean;
}

export function PopIn({
  children,
  delay = 0,
  style,
  fromScale = 0.88,
  offsetY = 14,
  replayOnFocus = true,
}: PopInProps) {
  const { enabled, bouncySpring } = useMotionEnabled();
  const isFocused = useIsFocused();

  const opacity = useSharedValue(enabled ? 0 : 1);
  const scale = useSharedValue(enabled ? fromScale : 1);
  const translateY = useSharedValue(enabled ? offsetY : 0);

  useEffect(() => {
    cancelAnimation(opacity);
    cancelAnimation(scale);
    cancelAnimation(translateY);

    if (!enabled) {
      opacity.set(1);
      scale.set(1);
      translateY.set(0);
      return;
    }

    if (replayOnFocus && !isFocused) {
      return;
    }

    opacity.set(0);
    scale.set(fromScale);
    translateY.set(offsetY);

    opacity.set(withDelay(delay, withTiming(1, { duration: 190 })));
    scale.set(withDelay(delay, withSpring(1, bouncySpring)));
    translateY.set(withDelay(delay, withSpring(0, bouncySpring)));
  }, [
    delay,
    enabled,
    isFocused,
    replayOnFocus,
    fromScale,
    offsetY,
    bouncySpring,
    opacity,
    scale,
    translateY,
  ]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  return <Animated.View style={[style, animStyle]}>{children}</Animated.View>;
}
