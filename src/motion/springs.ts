import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useReducedMotion } from 'react-native-reanimated';

export type MotionIntensity = 'cute' | 'standard' | 'reduced';

export const springs = {
  snappy: { damping: 20, stiffness: 320, mass: 0.8 },
  bouncy: { damping: 11, stiffness: 230, mass: 0.85 },
  cute: { damping: 9, stiffness: 200, mass: 0.8 },
  gentle: { damping: 18, stiffness: 140, mass: 1 },
} as const;

export const reducedTiming = { duration: 150 } as const;

export function triggerHaptic(kind: 'light' | 'medium' | 'success' | 'warning' = 'light') {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'success') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (kind === 'warning') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else if (kind === 'medium') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // ignore unsupported haptic platforms
  }
}

export function useEffectiveMotion(preference: MotionIntensity = 'cute') {
  const systemReduced = useReducedMotion();
  const isReduced = systemReduced || preference === 'reduced';
  return {
    isReduced,
    intensity: isReduced ? ('reduced' as const) : preference,
    spring: preference === 'cute' ? springs.cute : springs.snappy,
    bouncySpring: preference === 'cute' ? springs.bouncy : springs.snappy,
  };
}
