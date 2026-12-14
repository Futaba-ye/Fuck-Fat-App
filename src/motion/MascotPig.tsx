import React, { useEffect } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import { springs, useMotionEnabled } from './springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies } from '@/theme/tokens';

const PIG_ANIMATED = require('@/assets/pig/pig-walk.webp');
const PIG_STATIC = require('@/assets/pig/pig-static.png');
const PARTY_ANIMATED = require('@/assets/pig/party.webp');
const HEART_ANIMATED = require('@/assets/pig/heart-grow.webp');

export type PigMood = 'idle' | 'think' | 'cheer' | 'sleep' | 'avatar';

interface MascotPigProps {
  mood?: PigMood;
  size?: number;
  style?: StyleProp<ViewStyle>;
  animate?: boolean;
}

export function MascotPig({
  mood = 'idle',
  size = 76,
  style,
  animate = true,
}: MascotPigProps) {
  const { colors } = useAppTheme();
  const { enabled } = useMotionEnabled();
  const isFocused = useIsFocused();
  const shouldAnimate = animate && enabled && isFocused;

  const bobY = useSharedValue(0);
  const tilt = useSharedValue(0);
  const scaleY = useSharedValue(1);
  const zzzOpacity = useSharedValue(0.6);

  useEffect(() => {
    cancelAnimation(bobY);
    cancelAnimation(tilt);
    cancelAnimation(scaleY);
    cancelAnimation(zzzOpacity);

    if (!shouldAnimate) {
      bobY.set(0);
      tilt.set(0);
      scaleY.set(1);
      zzzOpacity.set(0.8);
      return;
    }

    if (mood === 'cheer') {
      bobY.set(
        withRepeat(
          withSequence(withSpring(-10, springs.cute), withSpring(0, springs.bouncy)),
          -1,
          false
        )
      );
      tilt.set(
        withRepeat(
          withSequence(
            withTiming(-5, { duration: 220 }),
            withTiming(5, { duration: 220 }),
            withTiming(0, { duration: 180 })
          ),
          -1,
          false
        )
      );
    } else if (mood === 'think') {
      tilt.set(
        withRepeat(
          withSequence(
            withTiming(-4, { duration: 900, easing: Easing.inOut(Easing.ease) }),
            withTiming(3, { duration: 900, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      bobY.set(
        withRepeat(
          withSequence(withTiming(-2.5, { duration: 900 }), withTiming(0, { duration: 900 })),
          -1,
          true
        )
      );
    } else if (mood === 'sleep') {
      scaleY.set(
        withRepeat(
          withSequence(
            withTiming(1.04, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
            withTiming(0.97, { duration: 1400, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
      zzzOpacity.set(
        withRepeat(
          withSequence(withTiming(1, { duration: 1200 }), withTiming(0.3, { duration: 1200 })),
          -1,
          true
        )
      );
    } else if (mood === 'idle') {
      bobY.set(
        withRepeat(
          withSequence(
            withTiming(-3, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
            withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
    }
  }, [mood, shouldAnimate, bobY, tilt, scaleY, zzzOpacity]);

  const bodyAnim = useAnimatedStyle(() => ({
    transform: [
      { translateY: bobY.value },
      { rotate: `${tilt.value}deg` },
      { scaleY: scaleY.value },
    ],
  }));

  const zzzAnim = useAnimatedStyle(() => ({
    opacity: zzzOpacity.value,
    transform: [{ translateY: -4 * zzzOpacity.value }],
  }));

  const source = shouldAnimate && mood !== 'sleep' ? PIG_ANIMATED : PIG_STATIC;
  const imgSize = mood === 'avatar' ? size * 0.82 : size;

  const pigBody = (
    <Animated.View style={[{ width: imgSize, height: imgSize }, bodyAnim]}>
      <Image
        source={source}
        style={{ width: imgSize, height: imgSize }}
        contentFit="contain"
        autoplay={shouldAnimate}
      />

      {mood === 'think' ? (
        <Svg
          width={imgSize}
          height={imgSize}
          viewBox="0 0 100 100"
          style={StyleSheet.absoluteFill}
          pointerEvents="none">
          <Circle
            cx={22}
            cy={49}
            r={8.2}
            fill="rgba(255,255,255,0.28)"
            stroke={colors.ink}
            strokeWidth={2.4}
          />
          <Circle
            cx={42}
            cy={53}
            r={8.2}
            fill="rgba(255,255,255,0.28)"
            stroke={colors.ink}
            strokeWidth={2.4}
          />
          <Line x1={30} y1={50.5} x2={34} y2={51.5} stroke={colors.ink} strokeWidth={2.4} />
          <Line x1={49.5} y1={51} x2={57} y2={45} stroke={colors.ink} strokeWidth={2.2} />
        </Svg>
      ) : null}
    </Animated.View>
  );

  if (mood === 'avatar') {
    return (
      <View
        style={[
          styles.avatarRing,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.accentSoft,
            borderColor: colors.border,
          },
          style,
        ]}>
        {pigBody}
      </View>
    );
  }

  return (
    <View style={[styles.wrap, style]}>
      {mood === 'cheer' && shouldAnimate ? (
        <Image
          source={PARTY_ANIMATED}
          style={[
            styles.sideSticker,
            { width: size * 0.42, height: size * 0.42, left: -size * 0.28 },
          ]}
          contentFit="contain"
          autoplay
        />
      ) : null}

      {pigBody}

      {mood === 'cheer' && shouldAnimate ? (
        <Image
          source={HEART_ANIMATED}
          style={[
            styles.sideSticker,
            { width: size * 0.36, height: size * 0.36, right: -size * 0.22, top: -4 },
          ]}
          contentFit="contain"
          autoplay
        />
      ) : null}

      {mood === 'sleep' ? (
        <Animated.View style={[styles.zzzBadge, zzzAnim]}>
          <Text style={[styles.zzzText, { color: colors.accentStrong }]}>Zzz</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarRing: {
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sideSticker: {
    position: 'absolute',
    top: 2,
  },
  zzzBadge: {
    position: 'absolute',
    top: -4,
    right: -6,
  },
  zzzText: {
    fontFamily: fontFamilies.comic,
    fontSize: 16,
  },
});
