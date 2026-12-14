import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { springs, useEffectiveMotion } from '@/motion/springs';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies } from '@/theme/tokens';

export interface BarDatum {
  label: string;
  value: number | null; // negative = deficit (bar goes down), positive = surplus (bar goes up)
}

interface DeficitBarChartProps {
  data: BarDatum[];
}

function AnimatedBar({
  item,
  index,
  maxAbs,
}: {
  item: BarDatum;
  index: number;
  maxAbs: number;
}) {
  const { colors } = useAppTheme();
  const motionPref = useSettingsStore((s) => s.motionIntensity);
  const { isReduced } = useEffectiveMotion(motionPref);

  const grow = useSharedValue(0);

  useEffect(() => {
    grow.value = 0;
    if (isReduced) {
      grow.value = withTiming(1, { duration: 150 });
    } else {
      grow.value = withDelay(index * 55, withSpring(1, springs.bouncy));
    }
  }, [item.value, index, isReduced, grow]);

  const val = item.value;
  const isSurplus = val !== null && val > 0;
  const isDeficit = val !== null && val < 0;
  const maxDown = 82;
  const maxUp = 44;

  const targetH =
    val === null || val === 0
      ? 0
      : isSurplus
        ? Math.max(14, Math.round((Math.abs(val) / maxAbs) * maxUp))
        : Math.max(16, Math.round((Math.abs(val) / maxAbs) * maxDown));

  // Alternate cute sakura pink and fresh mint green for deficit bars (just like our approved mockup!)
  const barColor = isSurplus
    ? colors.surplus
    : index % 3 === 1
      ? colors.deficitBar
      : colors.accent;

  const animBar = useAnimatedStyle(() => ({
    height: targetH * grow.value,
    opacity: val === null ? 0 : 1,
  }));

  return (
    <View style={styles.barCol}>
      {/* Upper zone (surplus bars grow upward from 0-line) */}
      <View style={styles.upperZone}>
        {isSurplus ? (
          <View style={styles.upStack}>
            <Text style={[styles.barNum, { color: colors.surplus }]}>
              +{val}
            </Text>
            <Animated.View
              style={[
                styles.barRect,
                styles.barUp,
                { backgroundColor: barColor, borderColor: colors.border },
                animBar,
              ]}
            />
          </View>
        ) : null}
      </View>

      {/* Zero line */}
      <View style={[styles.zeroDash, { borderTopColor: colors.border }]} />

      {/* Lower zone (deficit bars grow downward from 0-line) */}
      <View style={styles.lowerZone}>
        {isDeficit ? (
          <View style={styles.downStack}>
            <Animated.View
              style={[
                styles.barRect,
                styles.barDown,
                { backgroundColor: barColor, borderColor: colors.border },
                animBar,
              ]}
            />
            <Text style={[styles.barNum, { color: colors.ink }]}>{val}</Text>
          </View>
        ) : val === null ? (
          <Text style={[styles.emptyDash, { color: colors.inkMuted }]}>-</Text>
        ) : null}
      </View>

      {/* X-axis label */}
      <Text style={[styles.axisLabel, { color: colors.inkSub }]} numberOfLines={1}>
        {item.label}
      </Text>
    </View>
  );
}

export function DeficitBarChart({ data }: DeficitBarChartProps) {
  const { colors } = useAppTheme();

  const maxAbs = Math.max(
    300,
    ...data.map((d) => (d.value !== null ? Math.abs(d.value) : 0))
  );

  return (
    <View style={styles.container}>
      <Text style={[styles.zeroLabel, { color: colors.inkSub }]}>0线</Text>
      <View style={styles.barsRow}>
        {data.map((item, idx) => (
          <AnimatedBar key={`${item.label}-${idx}`} item={item} index={idx} maxAbs={maxAbs} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    paddingTop: 6,
  },
  zeroLabel: {
    position: 'absolute',
    left: 0,
    top: 46,
    fontSize: 11,
    fontWeight: '700',
    zIndex: 2,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingLeft: 20,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
  },
  upperZone: {
    height: 62,
    justifyContent: 'flex-end',
    alignItems: 'center',
    width: '100%',
  },
  upStack: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  zeroDash: {
    width: '100%',
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
  },
  lowerZone: {
    height: 108,
    justifyContent: 'flex-start',
    alignItems: 'center',
    width: '100%',
  },
  downStack: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  barRect: {
    width: 24,
    borderWidth: 1.8,
  },
  barUp: {
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomWidth: 0,
  },
  barDown: {
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    borderTopWidth: 0,
  },
  barNum: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 11,
    marginVertical: 3,
  },
  emptyDash: {
    fontSize: 12,
    marginTop: 8,
  },
  axisLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
});
