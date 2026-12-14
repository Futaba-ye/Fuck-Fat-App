import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { PaperBackground } from '@/components/PaperBackground';
import { InkCard } from '@/components/InkCard';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FlameIcon,
  SparkleIcon,
} from '@/components/Icons';
import { Bouncy } from '@/motion/Bouncy';
import { PopIn } from '@/motion/PopIn';
import { RollingNumber } from '@/motion/RollingNumber';
import { triggerHaptic } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies, radii } from '@/theme/tokens';
import { db } from '@/db';
import { useSettingsStore } from '@/stores/settingsStore';
import { summarizeMonth } from '@/domain/calories';
import {
  buildMonthGrid,
  currentMonthStr,
  formatCnMonthDay,
  formatMonthTitle,
  shiftMonth,
  todayStr,
} from '@/domain/dates';
import type { DaySummary } from '@/domain/types';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'] as const;

export default function CalendarScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const dataVersion = useSettingsStore((s) => s.dataVersion);
  const dailyTarget = useSettingsStore((s) => s.profile.dailyTarget);

  const today = todayStr();
  const [month, setMonth] = useState(currentMonthStr());
  const [selectedDate, setSelectedDate] = useState(today);
  const [summaries, setSummaries] = useState<DaySummary[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void db.getMonthDaySummaries(month).then((list) => {
        if (active) setSummaries(list);
      });
      return () => {
        active = false;
      };
    }, [month])
  );

  useEffect(() => {
    let active = true;
    void db.getMonthDaySummaries(month).then((list) => {
      if (active) setSummaries(list);
    });
    return () => {
      active = false;
    };
  }, [month, dataVersion]);

  const summaryMap = useMemo(() => {
    const m = new Map<string, DaySummary>();
    for (const s of summaries) m.set(s.date, s);
    return m;
  }, [summaries]);

  const monthStats = useMemo(
    () => summarizeMonth(month, summaries, dailyTarget),
    [month, summaries, dailyTarget]
  );

  const cells = useMemo(() => buildMonthGrid(month), [month]);

  const goMonth = useCallback((delta: number) => {
    triggerHaptic('light');
    setMonth((prev) => shiftMonth(prev, delta));
  }, []);

  // Horizontal swipe gesture across calendar grid to switch months
  const swipeGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-32, 32])
        .failOffsetY([-20, 20])
        .onEnd((e) => {
          if (e.translationX < -55) {
            runOnJS(goMonth)(1);
          } else if (e.translationX > 55) {
            runOnJS(goMonth)(-1);
          }
        }),
    [goMonth]
  );

  const previewDate = summaryMap.has(selectedDate)
    ? selectedDate
    : summaryMap.has(today)
      ? today
      : `${month}-01`;
  const previewSummary = summaryMap.get(previewDate) ?? null;

  const handleDayPress = (date: string) => {
    setSelectedDate(date);
    triggerHaptic('light');
    router.push(`/day/${date}`);
  };

  return (
    <PaperBackground variant="lined">
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top, 14) + 8, paddingBottom: 28 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Top Header Bar */}
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.ink }]}>热量日历</Text>

          <View style={styles.monthPillWrap}>
            <View
              pointerEvents="none"
              style={[styles.pillShadow, { backgroundColor: colors.shadow }]}
            />
            <View
              style={[
                styles.monthPill,
                { backgroundColor: colors.accent, borderColor: colors.border },
              ]}>
              <Bouncy onPress={() => goMonth(-1)} style={styles.arrowBtn}>
                <ChevronLeftIcon size={17} color={colors.ink} />
              </Bouncy>
              <Text style={[styles.monthText, { color: colors.ink }]}>
                {formatMonthTitle(month)}
              </Text>
              <Bouncy onPress={() => goMonth(1)} style={styles.arrowBtn}>
                <ChevronRightIcon size={17} color={colors.ink} />
              </Bouncy>
            </View>
          </View>
        </View>

        {/* Monthly Summary 3-Column Card */}
        <PopIn delay={0}>
          <InkCard style={styles.cardGap} contentStyle={styles.summaryCardBody}>
            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: colors.inkSub }]}>
                本月累计热量差
              </Text>
              <RollingNumber
                value={monthStats.totalDiff}
                signed
                color={
                  monthStats.recordedDays === 0
                    ? colors.inkMuted
                    : monthStats.totalDiff <= 0
                      ? colors.deficit
                      : colors.surplus
                }
                style={styles.summaryNum}
              />
              <Text style={[styles.summaryUnit, { color: colors.deficit }]}>
                kcal
              </Text>
            </View>

            <View style={[styles.colDivider, { backgroundColor: colors.divider }]} />

            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: colors.inkSub }]}>
                日均热量差
              </Text>
              <RollingNumber
                value={monthStats.avgDiff}
                signed
                color={
                  monthStats.recordedDays === 0
                    ? colors.inkMuted
                    : monthStats.avgDiff <= 0
                      ? colors.deficit
                      : colors.surplus
                }
                style={styles.summaryNum}
              />
              <Text style={[styles.summaryUnit, { color: colors.deficit }]}>
                kcal
              </Text>
            </View>

            <View style={[styles.colDivider, { backgroundColor: colors.divider }]} />

            <View style={styles.summaryCol}>
              <Text style={[styles.summaryLabel, { color: colors.inkSub }]}>
                达标天数
              </Text>
              <View
                style={[
                  styles.targetPill,
                  { backgroundColor: colors.accent, borderColor: colors.border },
                ]}>
                <Text style={[styles.targetText, { color: colors.ink }]}>
                  {monthStats.onTargetDays}天
                </Text>
              </View>
            </View>
          </InkCard>
        </PopIn>

        {/* Calendar Grid Card */}
        <PopIn delay={60}>
          <GestureDetector gesture={swipeGesture}>
            <InkCard style={styles.cardGap} contentStyle={styles.calCardBody}>
              {/* Weekday Header Strip */}
              <View
                style={[
                  styles.weekdayRow,
                  {
                    backgroundColor: colors.accentSoft,
                    borderBottomColor: colors.divider,
                  },
                ]}>
                {WEEKDAYS.map((w) => (
                  <View key={w} style={styles.weekdayCell}>
                    <Text style={[styles.weekdayText, { color: colors.ink }]}>
                      {w}
                    </Text>
                  </View>
                ))}
              </View>

              {/* 7-column Days Grid */}
              <View style={styles.gridWrap}>
                {cells.map((cell, index) => {
                  if (!cell.date || !cell.dayNum) {
                    return (
                      <View
                        key={`empty-${index}`}
                        style={[
                          styles.dayCell,
                          { borderColor: colors.divider },
                        ]}
                      />
                    );
                  }

                  const daySum = summaryMap.get(cell.date);
                  const isHidden = Boolean(daySum?.hideDiff);
                  const hasDiff = daySum && daySum.diff !== null && !isHidden;
                  const diff = isHidden ? null : (daySum?.diff ?? null);
                  const isHighlighted = cell.date === selectedDate || (selectedDate === '' && cell.date === today);
                  const isToday = cell.date === today;

                  const diffColor = isHidden
                    ? colors.inkMuted
                    : diff === null
                      ? colors.inkMuted
                      : diff < 0
                        ? colors.deficit
                        : diff > 0
                          ? colors.surplus
                          : colors.ink;

                  return (
                    <View
                      key={cell.date}
                      style={[
                        styles.dayCell,
                        { borderColor: colors.divider },
                      ]}>
                      <Bouncy
                        onPress={() => handleDayPress(cell.date!)}
                        scaleTo={0.88}
                        style={styles.dayTouch}>
                        {isHighlighted ? (
                          <View style={styles.stickerWrap}>
                            <View
                              style={[
                                styles.stickerShadow,
                                { backgroundColor: colors.shadow },
                              ]}
                            />
                            <View
                              style={[
                                styles.stickerBox,
                                {
                                  backgroundColor: colors.accent,
                                  borderColor: colors.border,
                                },
                              ]}>
                              <Text style={[styles.stickerDay, { color: colors.ink }]}>
                                {cell.dayNum}
                              </Text>
                              <Text
                                style={[
                                  styles.stickerDiff,
                                  {
                                    color: isHidden
                                      ? colors.inkSub
                                      : diff !== null && diff > 0
                                        ? colors.surplus
                                        : colors.deficit,
                                  },
                                ]}
                                numberOfLines={1}>
                                {isHidden
                                  ? '已隐藏'
                                  : diff !== null
                                    ? `${diff > 0 ? '+' : ''}${diff}`
                                    : '-'}
                              </Text>
                              <Text style={[styles.stickerUnit, { color: colors.ink }]}>
                                {isHidden ? '待定' : 'kcal'}
                              </Text>
                            </View>
                          </View>
                        ) : (
                          <View style={styles.normalCell}>
                            <View style={styles.dayNumRow}>
                              <Text
                                style={[
                                  styles.dayNum,
                                  {
                                    color: hasDiff || isHidden || isToday ? colors.ink : colors.inkMuted,
                                    fontWeight: isToday ? '800' : '700',
                                  },
                                ]}>
                                {cell.dayNum}
                              </Text>
                              {hasDiff && daySum?.activityMissing ? (
                                <View
                                  style={[
                                    styles.missingDot,
                                    { backgroundColor: colors.surplus },
                                  ]}
                                />
                              ) : null}
                            </View>
                            {isHidden ? (
                              <Text
                                style={[styles.hiddenMini, { color: colors.inkMuted }]}
                                numberOfLines={1}>
                                已隐藏
                              </Text>
                            ) : (
                              <Text
                                style={[styles.diffNum, { color: diffColor }]}
                                numberOfLines={1}>
                                {diff !== null
                                  ? `${diff > 0 ? '+' : ''}${diff}`
                                  : '-'}
                              </Text>
                            )}
                          </View>
                        )}
                      </Bouncy>
                    </View>
                  );
                })}
              </View>

              <View style={styles.calTipRow}>
                <SparkleIcon size={13} color={colors.inkSub} fill={colors.accentSoft} />
                <Text style={[styles.calTip, { color: colors.inkSub }]}>
                  点击任意日期查看当日热量报告（左右滑动可切月）
                </Text>
              </View>
            </InkCard>
          </GestureDetector>
        </PopIn>

        {/* Bottom Selected Date Preview Strip */}
        <PopIn delay={120}>
          <InkCard contentStyle={styles.previewBody}>
            <View style={styles.previewLeft}>
              <FlameIcon size={20} color={colors.ink} fill={colors.accent} />
              <Text style={[styles.previewText, { color: colors.ink }]} numberOfLines={1}>
                {formatCnMonthDay(previewDate)}{' '}
                {previewSummary?.hideDiff
                  ? '热量差已隐藏'
                  : previewSummary && previewSummary.diff !== null
                    ? `热量差 ${previewSummary.diff > 0 ? '+' : ''}${previewSummary.diff} kcal`
                    : '暂无热量记录'}
              </Text>
            </View>
            <Bouncy onPress={() => router.push(`/day/${previewDate}`)}>
              <View
                style={[
                  styles.viewBtn,
                  { backgroundColor: colors.accent, borderColor: colors.border },
                ]}>
                <Text style={[styles.viewBtnText, { color: colors.ink }]}>
                  查看报告
                </Text>
                <ChevronRightIcon size={15} color={colors.ink} />
              </View>
            </Bouncy>
          </InkCard>
        </PopIn>
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontFamily: fontFamilies.comic,
    fontSize: 28,
  },
  monthPillWrap: {
    position: 'relative',
    paddingRight: 2,
    paddingBottom: 3,
  },
  pillShadow: {
    position: 'absolute',
    top: 3,
    left: 2,
    right: 0,
    bottom: 0,
    borderRadius: radii.pill,
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: radii.pill,
    paddingHorizontal: 6,
    paddingVertical: 4,
    gap: 4,
  },
  arrowBtn: {
    padding: 4,
  },
  monthText: {
    fontSize: 14,
    fontWeight: '800',
    minWidth: 88,
    textAlign: 'center',
  },
  cardGap: {
    marginBottom: 14,
  },
  summaryCardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  colDivider: {
    width: 1,
    height: 44,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  summaryNum: {
    fontSize: 22,
  },
  summaryUnit: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 12,
    marginTop: -2,
  },
  targetPill: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1.8,
  },
  targetText: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 15,
  },
  calCardBody: {
    padding: 10,
  },
  weekdayRow: {
    flexDirection: 'row',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomWidth: 1,
    paddingVertical: 8,
  },
  weekdayCell: {
    flex: 1,
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: 13,
    fontWeight: '700',
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    height: 60,
    borderRightWidth: 0.6,
    borderBottomWidth: 0.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayTouch: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  normalCell: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  dayNumRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayNum: {
    fontSize: 14,
  },
  missingDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginLeft: 2,
    marginTop: -6,
  },
  diffNum: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 11.5,
    marginTop: 2,
  },
  hiddenMini: {
    fontSize: 9.5,
    fontWeight: '700',
    marginTop: 3,
  },
  stickerWrap: {
    position: 'relative',
    width: 48,
    height: 54,
    transform: [{ rotate: '-3deg' }],
    zIndex: 10,
  },
  stickerShadow: {
    position: 'absolute',
    top: 3,
    left: 2,
    width: 46,
    height: 52,
    borderRadius: 12,
  },
  stickerBox: {
    width: 46,
    height: 52,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerDay: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 15,
  },
  stickerDiff: {
    fontFamily: fontFamilies.number,
    fontSize: 11.5,
    lineHeight: 14,
  },
  stickerUnit: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 9,
    lineHeight: 11,
  },
  calTipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingTop: 10,
    paddingBottom: 2,
  },
  calTip: {
    fontSize: 11.5,
  },
  previewBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  previewLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    paddingRight: 8,
  },
  previewText: {
    fontSize: 14,
    fontWeight: '800',
    flexShrink: 1,
  },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 2,
    gap: 2,
  },
  viewBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
