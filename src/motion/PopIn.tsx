import React, { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { reducedTiming, useEffectiveMotion } from './springs';
import { useSettingsStore } from '@/stores/settingsStore';

interface PopInProps {
  children: React.ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  fromScale?: number;
  offsetY?: number;
}

export function PopIn({
  children,
  delay = 0,
  style,
  fromScale = 0.88,
  offsetY = 12,
}: PopInProps) {
  const motionPref = useSettingsStore((s) => s.motionIntensity);
  const { isReduced, bouncySpring } = useEffectiveMotion(motionPref);

  const opacity = useSharedValue(0);
  const scale = useSharedValue(isReduced ? 1 : fromScale);
  const translateY = useSharedValue(isReduced ? 0 : offsetY);

  useEffect(() => {
    if (isReduced) {
      opacity.value = withDelay(delay, withTiming(1, reducedTiming));
      scale.value = 1;
      translateY.value = 0;
    } else {
      opacity.value = withDelay(delay, withTiming(1, { duration: 180 }));
      scale.value = withDelay(delay, withSpring(1, bouncySpring));
      translateY.value = withDelay(delay, withSpring(0, bouncySpring));
    }
  }, [delay, isReduced, bouncySpring, opacity, scale, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  return <Animated.View style={[style, animStyle]}>{children}</Animated.View>;
}
