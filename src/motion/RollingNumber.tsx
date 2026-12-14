import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { springs, useEffectiveMotion } from './springs';
import { useSettingsStore } from '@/stores/settingsStore';
import { fontFamilies } from '@/theme/tokens';

interface RollingNumberProps {
  value: number;
  signed?: boolean;
  suffix?: string;
  style?: StyleProp<TextStyle>;
  suffixStyle?: StyleProp<TextStyle>;
  color?: string;
}

function formatNumber(val: number, signed: boolean): string {
  const rounded = Math.round(val);
  const absFormatted = Math.abs(rounded).toLocaleString('en-US');
  if (rounded < 0) return `-${absFormatted}`;
  if (signed && rounded > 0) return `+${absFormatted}`;
  return absFormatted;
}

export function RollingNumber({
  value,
  signed = false,
  suffix,
  style,
  suffixStyle,
  color,
}: RollingNumberProps) {
  const motionPref = useSettingsStore((s) => s.motionIntensity);
  const { isReduced } = useEffectiveMotion(motionPref);
  const [displayed, setDisplayed] = useState(value);
  const prevRef = useRef(value);
  const popScale = useSharedValue(1);
  const popY = useSharedValue(0);

  useEffect(() => {
    const startVal = prevRef.current;
    if (startVal === value || isReduced) {
      prevRef.current = value;
      return;
    }

    const direction = value > startVal ? -1 : 1;
    popScale.set(
      withSequence(
        withTiming(1.08, { duration: 110 }),
        withSpring(1, springs.bouncy)
      )
    );
    popY.set(
      withSequence(
        withTiming(direction * 4, { duration: 90 }),
        withSpring(0, springs.bouncy)
      )
    );

    const startTime = Date.now();
    const duration = 360;
    let rafId = 0;

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const t = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(Math.round(startVal + (value - startVal) * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
        setDisplayed(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      prevRef.current = value;
    };
  }, [value, isReduced, popScale, popY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: popY.value }, { scale: popScale.value }],
  }));

  const shownValue = isReduced ? value : displayed;

  return (
    <Animated.View style={[styles.row, animStyle]}>
      <Text style={[styles.num, color ? { color } : null, style]}>
        {formatNumber(shownValue, signed)}
      </Text>
      {suffix ? (
        <View style={styles.suffixWrap}>
          <Text style={[styles.suffix, color ? { color } : null, suffixStyle]}>{suffix}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  num: {
    fontFamily: fontFamilies.number,
    includeFontPadding: false,
  },
  suffixWrap: {
    marginLeft: 4,
  },
  suffix: {
    fontFamily: fontFamilies.numberBold,
    includeFontPadding: false,
  },
});
