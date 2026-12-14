import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useEffectiveMotion } from './springs';
import { useSettingsStore } from '@/stores/settingsStore';

interface SparkleBurstProps {
  /** Increment this trigger key each time you want a burst */
  trigger: number;
  size?: number;
}

const PARTICLES = [
  { angle: 0, dist: 44, kind: 'star', color: '#FF7FA6', scale: 1.0, delay: 0 },
  { angle: 45, dist: 50, kind: 'heart', color: '#FF5C8D', scale: 0.9, delay: 25 },
  { angle: 90, dist: 42, kind: 'star', color: '#FFB3C6', scale: 0.85, delay: 10 },
  { angle: 135, dist: 52, kind: 'heart', color: '#FF85A8', scale: 0.95, delay: 30 },
  { angle: 180, dist: 44, kind: 'star', color: '#FF96AC', scale: 1.0, delay: 0 },
  { angle: 225, dist: 48, kind: 'heart', color: '#F06A8E', scale: 0.85, delay: 20 },
  { angle: 270, dist: 46, kind: 'star', color: '#FFD1DC', scale: 1.05, delay: 15 },
  { angle: 315, dist: 50, kind: 'heart', color: '#FF7FA6', scale: 0.9, delay: 35 },
] as const;

function Particle({
  trigger,
  angle,
  dist,
  kind,
  color,
  scale,
  delay,
}: {
  trigger: number;
  angle: number;
  dist: number;
  kind: 'star' | 'heart';
  color: string;
  scale: number;
  delay: number;
}) {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (trigger <= 0) return;
    progress.value = 0;
    opacity.value = 0;
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: 640, easing: Easing.out(Easing.cubic) })
    );
    opacity.value = withDelay(
      delay,
      withSequence(
        withTiming(1, { duration: 120 }),
        withDelay(240, withTiming(0, { duration: 280 }))
      )
    );
  }, [trigger, delay, progress, opacity]);

  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad) * dist;
  const dy = Math.sin(rad) * dist;

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: dx * progress.value },
      { translateY: dy * progress.value - 8 * progress.value },
      { scale: scale * (0.4 + 0.8 * Math.sin(progress.value * Math.PI)) },
      { rotate: `${progress.value * 45}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.particle, style]}>
      <Svg width={16} height={16} viewBox="0 0 24 24">
        {kind === 'star' ? (
          <Path
            d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"
            fill={color}
            stroke="#2E161C"
            strokeWidth={1.6}
          />
        ) : (
          <Path
            d="M12 21C12 21 3 14.8 3 8.5C3 5.5 5.4 3.5 8 3.5C9.8 3.5 11.3 4.5 12 6C12.7 4.5 14.2 3.5 16 3.5C18.6 3.5 21 5.5 21 8.5C21 14.8 12 21 12 21Z"
            fill={color}
            stroke="#2E161C"
            strokeWidth={1.6}
          />
        )}
      </Svg>
    </Animated.View>
  );
}

export function SparkleBurst({ trigger, size = 120 }: SparkleBurstProps) {
  const motionPref = useSettingsStore((s) => s.motionIntensity);
  const { isReduced } = useEffectiveMotion(motionPref);
  if (isReduced || trigger <= 0) return null;

  return (
    <View
      pointerEvents="none"
      style={[styles.container, { width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }]}>
      {PARTICLES.map((p, idx) => (
        <Particle key={idx} trigger={trigger} {...p} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  particle: {
    position: 'absolute',
  },
});
