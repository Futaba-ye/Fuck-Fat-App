import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSettingsStore } from '@/stores/settingsStore';

export const springs = {
  snappy: { damping: 20, stiffness: 320, mass: 0.8 },
  bouncy: { damping: 11, stiffness: 230, mass: 0.85 },
  cute: { damping: 9, stiffness: 200, mass: 0.8 },
  gentle: { damping: 18, stiffness: 140, mass: 1 },
} as const;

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

/**
 * Unified ON/OFF motion switch:
 * - ON: all Telegram-style cute spring animations active
 * - OFF: all animations disabled cleanly
 */
export function useMotionEnabled() {
  const animationsEnabled = useSettingsStore((s) => s.animationsEnabled);
  return {
    enabled: animationsEnabled,
    spring: springs.cute,
    bouncySpring: springs.bouncy,
  };
}
