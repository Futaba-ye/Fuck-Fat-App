import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Bouncy } from '@/motion/Bouncy';
import { springs, useEffectiveMotion } from '@/motion/springs';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { CalendarIcon, PlusIcon, ProfileIcon, RecordIcon, ReportIcon } from './Icons';

interface TabItemMeta {
  name: string;
  label: string;
  renderIcon: (color: string) => React.ReactNode;
}

const TAB_ITEMS: TabItemMeta[] = [
  { name: 'index', label: '日历', renderIcon: (c) => <CalendarIcon size={21} color={c} /> },
  { name: 'record', label: '记录', renderIcon: (c) => <RecordIcon size={21} color={c} /> },
  { name: 'report', label: '报告', renderIcon: (c) => <ReportIcon size={21} color={c} /> },
  { name: 'profile', label: '我的', renderIcon: (c) => <ProfileIcon size={21} color={c} /> },
];

function TabButton({
  item,
  focused,
  onPress,
}: {
  item: TabItemMeta;
  focused: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  const motionPref = useSettingsStore((s) => s.motionIntensity);
  const { isReduced } = useEffectiveMotion(motionPref);

  const iconScale = useSharedValue(1);
  const iconRot = useSharedValue(0);
  const pillScale = useSharedValue(focused ? 1 : 0.85);
  const pillOpacity = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    if (focused) {
      if (isReduced) {
        pillOpacity.value = withTiming(1, { duration: 140 });
        pillScale.value = 1;
      } else {
        pillOpacity.value = withTiming(1, { duration: 150 });
        pillScale.value = withSpring(1, springs.cute);
        iconScale.value = withSequence(
          withTiming(0.82, { duration: 75 }),
          withSpring(1.16, springs.cute),
          withSpring(1, springs.bouncy)
        );
        iconRot.value = withSequence(
          withTiming(-9, { duration: 80 }),
          withSpring(6, springs.bouncy),
          withSpring(0, springs.snappy)
        );
      }
    } else {
      pillOpacity.value = withTiming(0, { duration: 130 });
      pillScale.value = withTiming(0.84, { duration: 130 });
    }
  }, [focused, isReduced, iconScale, iconRot, pillScale, pillOpacity]);

  const iconAnim = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }, { rotate: `${iconRot.value}deg` }],
  }));

  const pillAnim = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ scale: pillScale.value }],
  }));

  return (
    <Bouncy onPress={onPress} scaleTo={0.9} containerStyle={styles.tabSlot} style={styles.tabSlot}>
      <View style={styles.tabInner}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activePill,
            { backgroundColor: colors.accent },
            pillAnim,
          ]}
        />
        <Animated.View style={iconAnim}>
          {item.renderIcon(focused ? colors.ink : colors.inkSub)}
        </Animated.View>
        <Text
          style={[
            styles.tabLabel,
            {
              color: focused ? colors.ink : colors.inkSub,
              fontWeight: focused ? '800' : '600',
            },
          ]}>
          {item.label}
        </Text>
      </View>
    </Bouncy>
  );
}

export function CustomTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  const activeRouteName = state.routes[state.index]?.name ?? 'index';

  const handleTabPress = (routeName: string) => {
    const route = state.routes.find((r) => r.name === routeName);
    if (!route) return;
    const event = emitter.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (!event.defaultPrevented && activeRouteName !== routeName) {
      navigateToTab(route.key);
    }
  };

  return (
    <View
      style={[
        styles.barOuter,
        {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}>
      <View style={styles.row}>
        {/* Left 2 tabs */}
        {TAB_ITEMS.slice(0, 2).map((item) => (
          <TabButton
            key={item.name}
            item={item}
            focused={activeRouteName === item.name}
            onPress={() => handleTabPress(item.name)}
          />
        ))}

        {/* Raised center "+" button (Telegram / QQ Zone style) */}
        <View style={styles.plusAnchor}>
          <Bouncy
            scaleTo={0.86}
            tiltDeg={12}
            haptic="medium"
            onPress={() => router.push('/entry/new')}>
            <View style={styles.plusWrap}>
              <View
                pointerEvents="none"
                style={[styles.plusShadow, { backgroundColor: colors.shadow }]}
              />
              <View
                style={[
                  styles.plusCircle,
                  {
                    backgroundColor: colors.accent,
                    borderColor: colors.border,
                  },
                ]}>
                <PlusIcon size={28} color={colors.ink} />
              </View>
            </View>
          </Bouncy>
        </View>

        {/* Right 2 tabs */}
        {TAB_ITEMS.slice(2, 4).map((item) => (
          <TabButton
            key={item.name}
            item={item}
            focused={activeRouteName === item.name}
            onPress={() => handleTabPress(item.name)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    borderTopWidth: 2,
    paddingTop: 6,
    paddingHorizontal: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 54,
  },
  tabSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInner: {
    width: 60,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    inset: 0,
    borderRadius: 16,
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  plusAnchor: {
    width: 74,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
  },
  plusWrap: {
    width: 60,
    height: 62,
    position: 'relative',
  },
  plusShadow: {
    position: 'absolute',
    top: 4,
    left: 2,
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  plusCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
