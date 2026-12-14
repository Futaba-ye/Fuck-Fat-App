import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Bouncy } from '@/motion/Bouncy';
import { MascotPig } from '@/motion/MascotPig';
import { SparkleBurst } from '@/motion/SparkleBurst';
import { springs, triggerHaptic, useMotionEnabled } from '@/motion/springs';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies, radii } from '@/theme/tokens';

/**
 * Telegram-style animated floating pink piggy reminder banner.
 * Drops down with elastic spring physics, supports swipe-up dismiss,
 * and respects the global ON/OFF animation toggle.
 */
export function ReminderBanner() {
  const { colors } = useAppTheme();
  const { enabled: animationsEnabled } = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const banner = useSettingsStore((s) => s.activeReminderBanner);
  const dismiss = useSettingsStore((s) => s.dismissReminderBanner);

  const translateY = useSharedValue(-180);
  const scale = useSharedValue(0.92);
  const opacity = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(translateY);
    cancelAnimation(scale);
    cancelAnimation(opacity);

    if (!banner) {
      translateY.set(-180);
      opacity.set(0);
      return;
    }

    triggerHaptic('success');

    if (animationsEnabled) {
      translateY.set(-160);
      scale.set(0.9);
      opacity.set(0);

      translateY.set(withSpring(0, springs.cute));
      scale.set(withSpring(1, springs.bouncy));
      opacity.set(withTiming(1, { duration: 180 }));
    } else {
      translateY.set(0);
      scale.set(1);
      opacity.set(1);
    }

    const timer = setTimeout(() => {
      if (animationsEnabled) {
        opacity.set(withTiming(0, { duration: 200 }));
        translateY.set(
          withTiming(-160, { duration: 220 }, () => {
            runOnJS(dismiss)();
          })
        );
      } else {
        dismiss();
      }
    }, 6500);

    return () => clearTimeout(timer);
  }, [banner, animationsEnabled, translateY, scale, opacity, dismiss]);

  const handleDismiss = () => {
    if (!animationsEnabled) {
      dismiss();
      return;
    }
    opacity.set(withTiming(0, { duration: 150 }));
    translateY.set(
      withTiming(-160, { duration: 180 }, () => {
        runOnJS(dismiss)();
      })
    );
  };

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      if (!animationsEnabled) return;
      if (e.translationY < 0) {
        translateY.set(e.translationY);
      } else {
        translateY.set(e.translationY * 0.22);
      }
    })
    .onEnd((e) => {
      if (e.translationY < -35 || e.velocityY < -400) {
        runOnJS(handleDismiss)();
      } else if (animationsEnabled) {
        translateY.set(withSpring(0, springs.bouncy));
      } else {
        translateY.set(0);
      }
    });

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  if (!banner) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { top: Math.max(insets.top, 10) + 6 }]}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.wrap, animStyle]}>
          <View
            pointerEvents="none"
            style={[styles.shadow, { backgroundColor: colors.shadow }]}
          />
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}>
            <SparkleBurst trigger={banner.id} size={96} />
            <MascotPig mood="cheer" size={48} />
            <View style={styles.textWrap}>
              <Text style={[styles.title, { color: colors.ink }]} numberOfLines={1}>
                {banner.title}
              </Text>
              <Text style={[styles.body, { color: colors.inkSub }]} numberOfLines={2}>
                {banner.body}
              </Text>
            </View>
            <View style={styles.actions}>
              <Bouncy
                onPress={() => {
                  handleDismiss();
                  router.push('/entry/new');
                }}>
                <View
                  style={[
                    styles.goBtn,
                    { backgroundColor: colors.accent, borderColor: colors.border },
                  ]}>
                  <Text style={[styles.goText, { color: colors.ink }]}>去记录</Text>
                </View>
              </Bouncy>
              <Bouncy onPress={handleDismiss} style={styles.closeTap}>
                <Text style={[styles.closeText, { color: colors.inkSub }]}>✕</Text>
              </Bouncy>
            </View>
          </View>
          <View style={[styles.swipeHintBar, { backgroundColor: colors.divider }]} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 999,
  },
  wrap: {
    position: 'relative',
    paddingRight: 3,
    paddingBottom: 4,
  },
  shadow: {
    position: 'absolute',
    top: 4,
    left: 3,
    right: 0,
    bottom: 6,
    borderRadius: 18,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2.2,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontFamily: fontFamilies.comic,
    fontSize: 15,
  },
  body: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  goBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.8,
  },
  goText: {
    fontSize: 12,
    fontWeight: '800',
  },
  closeTap: {
    padding: 4,
  },
  closeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  swipeHintBar: {
    width: 34,
    height: 3.5,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 4,
  },
});
