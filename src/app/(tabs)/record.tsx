import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { PaperBackground } from '@/components/PaperBackground';
import { InkCard } from '@/components/InkCard';
import { MealTag } from '@/components/MealTag';
import { KcalText } from '@/components/KcalText';
import { EntryRow } from '@/components/EntryRow';
import { PillButton } from '@/components/PillButton';
import { FlameIcon, PencilIcon, SparkleIcon, TrashIcon } from '@/components/Icons';
import { Bouncy } from '@/motion/Bouncy';
import { PopIn } from '@/motion/PopIn';
import { RollingNumber } from '@/motion/RollingNumber';
import { MascotPig } from '@/motion/MascotPig';
import { SparkleBurst } from '@/motion/SparkleBurst';
import { SlideSheet } from '@/motion/SlideSheet';
import { springs, triggerHaptic, useMotionEnabled } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies, radii } from '@/theme/tokens';
import { db } from '@/db';
import { useSettingsStore } from '@/stores/settingsStore';
import { isOnTarget } from '@/domain/calories';
import { formatCnDateWithWeekday, todayStr } from '@/domain/dates';
import { MEAL_META } from '@/domain/meals';
import type { DaySummary, FoodEntry } from '@/domain/types';

const QUICK_TDEE = [200, 350, 500, 650, 800];

export default function TodayRecordScreen() {
  const { colors } = useAppTheme();
  const { enabled: animationsEnabled } = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const dataVersion = useSettingsStore((s) => s.dataVersion);
  const bumpDataVersion = useSettingsStore((s) => s.bumpDataVersion);
  const dailyTarget = useSettingsStore((s) => s.profile.dailyTarget);
  const lastCelebratedDate = useSettingsStore((s) => s.lastCelebratedDate);
  const markCelebratedDate = useSettingsStore((s) => s.markCelebratedDate);

  const today = todayStr();
  const [summary, setSummary] = useState<DaySummary | null>(null);
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [tdeeSheetOpen, setTdeeSheetOpen] = useState(false);
  const [tdeeDraft, setTdeeDraft] = useState('');
  const [actionEntry, setActionEntry] = useState<FoodEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FoodEntry | null>(null);
  const [celebrateTrigger, setCelebrateTrigger] = useState(0);
  const [showCheerBanner, setShowCheerBanner] = useState(false);

  const progressRatio = useSharedValue(0);

  const applyTodayData = useCallback(
    (sum: DaySummary, list: FoodEntry[]) => {
      setSummary(sum);
      setEntries(list);

      const ratio = sum.burn > 0 ? Math.min(1, sum.intake / sum.burn) : 0;
      if (animationsEnabled) {
        progressRatio.set(withSpring(ratio, springs.gentle));
      } else {
        progressRatio.set(ratio);
      }

      if (!sum.hideDiff && isOnTarget(sum.diff, dailyTarget) && lastCelebratedDate !== today) {
        markCelebratedDate(today);
        setCelebrateTrigger((v) => v + 1);
        setShowCheerBanner(true);
        triggerHaptic('success');
      }
    },
    [today, dailyTarget, lastCelebratedDate, markCelebratedDate, progressRatio, animationsEnabled]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([
        db.getDaySummary(today),
        db.getFoodEntriesByDate(today),
      ]).then(([sum, list]) => {
        if (active) applyTodayData(sum, list);
      });
      return () => {
        active = false;
      };
    }, [today, applyTodayData])
  );

  useEffect(() => {
    let active = true;
    void Promise.all([
      db.getDaySummary(today),
      db.getFoodEntriesByDate(today),
    ]).then(([sum, list]) => {
      if (active) applyTodayData(sum, list);
    });
    return () => {
      active = false;
    };
  }, [today, dataVersion, applyTodayData]);

  const barFillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(4, Math.round(progressRatio.value * 100))}%`,
  }));

  const openTdeeSheet = () => {
    setTdeeDraft(
      summary?.activity !== null && summary?.activity !== undefined
        ? String(summary.activity)
        : ''
    );
    setTdeeSheetOpen(true);
  };

  const handleSaveTdee = async () => {
    const trimmed = tdeeDraft.trim();
    const num = trimmed === '' ? null : Number(trimmed);
    if (num !== null && (!Number.isFinite(num) || num < 0 || num > 8000)) {
      Alert.alert('数值有误', '请输入 0–8000 之间的活动消耗数值');
      return;
    }
    await db.setDayActivity(today, num === null ? null : Math.round(num));
    setTdeeSheetOpen(false);
    bumpDataVersion();
    triggerHaptic('success');
  };

  const handleDuplicateEntry = async (entry: FoodEntry) => {
    setActionEntry(null);
    await db.createFoodEntry({
      date: today,
      mealType: entry.mealType,
      eatenAt: entry.eatenAt,
      name: entry.name,
      kcal: entry.kcal,
      note: entry.note,
      photoUri: entry.photoUri,
      source: entry.source,
    });
    bumpDataVersion();
    triggerHaptic('success');
  };

  const handleToggleHideToday = async (next: boolean) => {
    await db.setDayHideDiff(today, next);
    bumpDataVersion();
    triggerHaptic('light');
  };

  const handleRequestDeleteEntry = (entry: FoodEntry) => {
    setActionEntry(null);
    setDeleteTarget(entry);
  };

  const handleConfirmDeleteEntry = async () => {
    if (!deleteTarget) return;
    await db.deleteFoodEntry(deleteTarget.id);
    setDeleteTarget(null);
    bumpDataVersion();
    triggerHaptic('warning');
  };

  const diffValue = summary?.diff ?? 0;
  const diffColor =
    summary?.diff === null || summary?.diff === undefined
      ? colors.inkSub
      : diffValue < 0
        ? colors.deficit
        : diffValue > 0
          ? colors.surplus
          : colors.ink;

  return (
    <PaperBackground variant="lined">
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top, 14) + 8, paddingBottom: 32 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Header Bar */}
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.ink }]}>今日记录</Text>
            <SparkleIcon size={18} color={colors.ink} fill={colors.accent} />
          </View>
          <View style={styles.dateBadgeWrap}>
            <View
              pointerEvents="none"
              style={[styles.badgeShadow, { backgroundColor: colors.shadow }]}
            />
            <View
              style={[
                styles.dateBadge,
                { backgroundColor: colors.accent, borderColor: colors.border },
              ]}>
              <Text style={[styles.dateBadgeText, { color: colors.ink }]}>
                {formatCnDateWithWeekday(today)}
              </Text>
            </View>
          </View>
        </View>

        {/* Hero Calorie Diff Dashboard Card */}
        <PopIn delay={0}>
          <InkCard style={styles.cardGap}>
            <View style={styles.heroInner}>
              <SparkleBurst trigger={celebrateTrigger} />
              <Text style={[styles.heroLabel, { color: colors.ink }]}>
                当前热量差（摄入 - 消耗）
              </Text>

              <View style={styles.heroNumRow}>
                <SparkleIcon size={16} color={colors.ink} fill={colors.accentSoft} />
                {summary?.hideDiff ? (
                  <Text style={[styles.emptyHero, { color: colors.inkSub, fontSize: 28 }]}>
                    已隐藏（消耗待定）
                  </Text>
                ) : summary?.diff === null ? (
                  <Text style={[styles.emptyHero, { color: colors.inkMuted }]}>
                    -- kcal
                  </Text>
                ) : (
                  <RollingNumber
                    value={diffValue}
                    signed
                    suffix="kcal"
                    color={diffColor}
                    style={styles.heroNum}
                    suffixStyle={styles.heroUnit}
                  />
                )}
                <SparkleIcon size={16} color={colors.ink} fill={colors.accentSoft} />
              </View>

              {/* Hand-drawn spring progress bar */}
              <View
                style={[
                  styles.progressTrack,
                  {
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.border,
                  },
                ]}>
                <Animated.View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor:
                        summary && summary.intake > summary.burn
                          ? colors.surplus
                          : colors.accent,
                      borderRightColor: colors.border,
                    },
                    barFillStyle,
                  ]}
                />
              </View>

              {/* Intake vs Burn side-by-side pills */}
              <View style={styles.statPillRow}>
                <View
                  style={[
                    styles.statPill,
                    { backgroundColor: colors.accentSoft, borderColor: colors.border },
                  ]}>
                  <Text style={[styles.statPillLabel, { color: colors.inkSub }]}>
                    总摄入
                  </Text>
                  <KcalText value={summary?.intake ?? 0} size={17} unitSize={12} />
                </View>
                <View
                  style={[
                    styles.statPill,
                    { backgroundColor: colors.accentSoft, borderColor: colors.border },
                  ]}>
                  <Text style={[styles.statPillLabel, { color: colors.inkSub }]}>
                    总消耗
                  </Text>
                  <KcalText value={summary?.burn ?? 0} size={17} unitSize={12} />
                </View>
              </View>

              {/* Goal-met cute piggy celebration strip */}
              {showCheerBanner && isOnTarget(summary?.diff ?? null, dailyTarget) ? (
                <PopIn style={[styles.cheerStrip, { backgroundColor: colors.deficitSoft, borderColor: colors.deficit }]}>
                  <MascotPig mood="cheer" size={44} />
                  <View style={styles.cheerTextWrap}>
                    <Text style={[styles.cheerTitle, { color: colors.deficit }]}>
                      太棒啦！今日达成 {dailyTarget} kcal 热量差目标！
                    </Text>
                    <Text style={[styles.cheerSub, { color: colors.inkSub }]}>
                      小猪为你疯狂撒花，继续保持健康节奏～
                    </Text>
                  </View>
                </PopIn>
              ) : null}
            </View>
          </InkCard>
        </PopIn>

        {/* Today Burn Calculation Card (BMR + TDEE) */}
        <PopIn delay={60}>
          <InkCard style={styles.cardGap}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                今日消耗计算（BMR + TDEE）
              </Text>
              <FlameIcon size={18} color={colors.ink} fill={colors.accent} />
            </View>

            {/* BMR row */}
            <Bouncy onPress={() => router.push('/settings/bmr')}>
              <View
                style={[
                  styles.burnRow,
                  {
                    borderBottomColor: colors.divider,
                    borderBottomWidth: 1,
                    borderStyle: 'dashed',
                  },
                ]}>
                <MealTag label="默认BMR" tone="soft" style={styles.burnTag} />
                <View style={styles.burnMid}>
                  <Text style={[styles.burnTitle, { color: colors.ink }]}>
                    基础代谢
                  </Text>
                  <Text style={[styles.burnSub, { color: colors.inkSub }]}>
                    可在设置修改
                  </Text>
                </View>
                <KcalText value={summary?.bmr ?? 1450} size={18} unitSize={12} />
              </View>
            </Bouncy>

            {/* TDEE active burn row */}
            <View
              style={[
                styles.burnRow,
                {
                  borderBottomColor: colors.divider,
                  borderBottomWidth: 1,
                  borderStyle: 'dashed',
                },
              ]}>
              <MealTag label="今日TDEE" tone="primary" style={styles.burnTag} />
              <View style={styles.burnMid}>
                <Text style={[styles.burnTitle, { color: colors.ink }]}>
                  今日活动消耗
                </Text>
                <Text style={[styles.burnSub, { color: summary?.activityMissing ? colors.surplus : colors.inkSub }]}>
                  {summary?.activityMissing ? '今日未填，暂按 0 计算' : '每日填写 · 点击修改'}
                </Text>
              </View>
              <Bouncy onPress={openTdeeSheet}>
                <View
                  style={[
                    styles.tdeeBtn,
                    { backgroundColor: colors.accent, borderColor: colors.border },
                  ]}>
                  <Text style={[styles.tdeeBtnText, { color: colors.ink }]}>
                    {summary?.activityMissing
                      ? '填写'
                      : `${summary?.activity ?? 0} kcal`}
                  </Text>
                  <PencilIcon size={13} color={colors.ink} />
                </View>
              </Bouncy>
            </View>

            {/* Hide today's diff toggle when burn is uncertain */}
            <View style={styles.hideTodayRow}>
              <View style={styles.flex1}>
                <Text style={[styles.hideTodayTitle, { color: colors.ink }]}>
                  🙈 消耗不确定，隐藏今日热量差
                </Text>
                <Text style={[styles.burnSub, { color: colors.inkSub }]}>
                  日历隐藏今日数值，不拉偏月度统计
                </Text>
              </View>
              <Switch
                value={Boolean(summary?.hideDiff)}
                onValueChange={(v) => void handleToggleHideToday(v)}
                trackColor={{ false: colors.divider, true: colors.accent }}
                thumbColor={colors.ink}
              />
            </View>
          </InkCard>
        </PopIn>

        {/* Today's Intake List Card */}
        <PopIn delay={120}>
          <InkCard>
            <View style={styles.sectionHeaderBetween}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                今日摄入记录
              </Text>
              <Text style={[styles.hintText, { color: colors.inkSub }]}>
                点击修改 · 长按更多
              </Text>
            </View>

            {entries.length === 0 ? (
              <View style={styles.emptyState}>
                <MascotPig mood="sleep" size={86} />
                <Text style={[styles.emptyTitle, { color: colors.ink }]}>
                  今天还没开饭吗？
                </Text>
                <Text style={[styles.emptySub, { color: colors.inkSub }]}>
                  点击底部中间的 ＋ 号，拍照或手动记下今天第一餐吧
                </Text>
                <PillButton
                  label="记下今天第一餐"
                  size="sm"
                  onPress={() => router.push('/entry/new')}
                  style={styles.emptyBtn}
                />
              </View>
            ) : (
              entries.map((item, idx) => (
                <EntryRow
                  key={item.id}
                  tagLabel={MEAL_META[item.mealType].label}
                  tagTone={MEAL_META[item.mealType].tagTone}
                  title={item.name}
                  subtitle={`${item.eatenAt}${item.note ? ` · ${item.note}` : ''}`}
                  kcal={item.kcal}
                  showEditIcon
                  showDivider={idx < entries.length - 1}
                  onPress={() => router.push(`/entry/${item.id}`)}
                  onLongPress={() => {
                    triggerHaptic('medium');
                    setActionEntry(item);
                  }}
                />
              ))
            )}
          </InkCard>
        </PopIn>
      </ScrollView>

      {/* Telegram-style Gesture Bottom Sheet for Editing Today's TDEE */}
      <SlideSheet visible={tdeeSheetOpen} onClose={() => setTdeeSheetOpen(false)}>
        <Text style={[styles.sheetTitle, { color: colors.ink }]}>
          填写今日活动消耗（TDEE 增量）
        </Text>
        <Text style={[styles.sheetSub, { color: colors.inkSub }]}>
          总消耗 = 基础代谢 {summary?.bmr ?? 1450} kcal + 今日活动消耗
        </Text>

        <View
          style={[
            styles.sheetInputRow,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
          ]}>
          <TextInput
            value={tdeeDraft}
            onChangeText={(t) => setTdeeDraft(t.replace(/[^\d]/g, ''))}
            placeholder="例如 550"
            placeholderTextColor={colors.inkMuted}
            keyboardType="number-pad"
            autoFocus
            style={[styles.sheetNumInput, { color: colors.ink }]}
          />
          <Text style={[styles.sheetUnit, { color: colors.ink }]}>kcal</Text>
        </View>

        <View style={styles.quickRow}>
          {QUICK_TDEE.map((val) => (
            <Bouncy
              key={val}
              onPress={() => setTdeeDraft(String(val))}
              style={[
                styles.quickPill,
                {
                  backgroundColor:
                    tdeeDraft === String(val) ? colors.accent : colors.accentSoft,
                  borderColor: colors.border,
                },
              ]}>
              <Text style={[styles.quickPillText, { color: colors.ink }]}>
                +{val}
              </Text>
            </Bouncy>
          ))}
        </View>

        <View style={styles.sheetActions}>
          <PillButton
            label="取消"
            variant="outline"
            onPress={() => setTdeeSheetOpen(false)}
            style={styles.flex1}
            fullWidth
          />
          <PillButton
            label="保存今日 TDEE"
            variant="primary"
            onPress={() => void handleSaveTdee()}
            style={styles.flex1}
            fullWidth
          />
        </View>
      </SlideSheet>

      {/* Telegram-style Long-Press Quick Preview & Actions Sheet */}
      <SlideSheet
        visible={Boolean(actionEntry)}
        onClose={() => setActionEntry(null)}>
        {actionEntry ? (
          <>
            <View style={styles.previewHeader}>
              <MealTag
                label={MEAL_META[actionEntry.mealType].label}
                tone={MEAL_META[actionEntry.mealType].tagTone}
              />
              <Text style={[styles.previewTitle, { color: colors.ink }]}>
                {actionEntry.name}
              </Text>
              <KcalText value={actionEntry.kcal} size={20} unitSize={13} />
            </View>
            <Text style={[styles.sheetSub, { color: colors.inkSub }]}>
              用餐时间：{actionEntry.eatenAt}
              {actionEntry.note ? ` · ${actionEntry.note}` : ''}
            </Text>

            <View style={styles.actionStack}>
              <PillButton
                label="编辑这条记录"
                variant="primary"
                icon={<PencilIcon size={16} color={colors.ink} />}
                onPress={() => {
                  const id = actionEntry.id;
                  setActionEntry(null);
                  router.push(`/entry/${id}`);
                }}
                fullWidth
              />
              <PillButton
                label="再记一条一样的"
                variant="soft"
                onPress={() => void handleDuplicateEntry(actionEntry)}
                fullWidth
              />
              <PillButton
                label="删除记录"
                variant="danger"
                icon={<TrashIcon size={16} color={colors.danger} />}
                onPress={() => handleRequestDeleteEntry(actionEntry)}
                fullWidth
              />
            </View>
          </>
        ) : null}
      </SlideSheet>

      {/* Cross-platform Confirm Delete Entry Sheet */}
      <SlideSheet
        visible={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}>
        {deleteTarget ? (
          <>
            <Text style={[styles.sheetTitle, { color: colors.danger }]}>
              确认删除这条记录？
            </Text>
            <Text style={[styles.sheetSub, { color: colors.inkSub }]}>
              将删除「{deleteTarget.name}」（{deleteTarget.kcal} kcal），删除后无法恢复。
            </Text>
            <View style={styles.sheetActions}>
              <PillButton
                label="取消"
                variant="outline"
                onPress={() => setDeleteTarget(null)}
                style={styles.flex1}
                fullWidth
              />
              <PillButton
                label="确认删除"
                variant="danger"
                onPress={() => void handleConfirmDeleteEntry()}
                style={styles.flex1}
                fullWidth
              />
            </View>
          </>
        ) : null}
      </SlideSheet>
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: fontFamilies.comic,
    fontSize: 28,
  },
  dateBadgeWrap: {
    position: 'relative',
    paddingRight: 2,
    paddingBottom: 3,
  },
  badgeShadow: {
    position: 'absolute',
    top: 3,
    left: 2,
    right: 0,
    bottom: 0,
    borderRadius: radii.pill,
  },
  dateBadge: {
    borderWidth: 2,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  dateBadgeText: {
    fontSize: 13,
    fontWeight: '800',
  },
  cardGap: {
    marginBottom: 14,
  },
  heroInner: {
    alignItems: 'center',
    position: 'relative',
  },
  heroLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  heroNumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 6,
  },
  heroNum: {
    fontSize: 44,
  },
  heroUnit: {
    fontSize: 24,
  },
  emptyHero: {
    fontFamily: fontFamilies.number,
    fontSize: 38,
  },
  progressTrack: {
    width: '100%',
    height: 15,
    borderRadius: radii.pill,
    borderWidth: 2,
    overflow: 'hidden',
    marginTop: 4,
    marginBottom: 14,
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
    borderRightWidth: 1.5,
  },
  statPillRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  statPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1.8,
  },
  statPillLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  cheerStrip: {
    marginTop: 12,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.6,
    borderRadius: 14,
    padding: 10,
    gap: 10,
  },
  cheerTextWrap: {
    flex: 1,
  },
  cheerTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  cheerSub: {
    fontSize: 11,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  sectionHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  hintText: {
    fontSize: 12,
  },
  burnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  burnTag: {
    marginRight: 10,
    minWidth: 66,
  },
  burnMid: {
    flex: 1,
    paddingRight: 8,
  },
  burnTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  burnSub: {
    fontSize: 11,
    marginTop: 2,
  },
  tdeeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 2,
  },
  tdeeBtnText: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 18,
  },
  emptyTitle: {
    fontFamily: fontFamilies.comic,
    fontSize: 18,
    marginTop: 8,
  },
  emptySub: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 14,
  },
  sheetTitle: {
    fontFamily: fontFamilies.comic,
    fontSize: 20,
    marginBottom: 4,
  },
  sheetSub: {
    fontSize: 12,
    marginBottom: 14,
  },
  sheetInputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    borderWidth: 2,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  sheetNumInput: {
    fontFamily: fontFamilies.number,
    fontSize: 32,
    flex: 1,
    paddingVertical: 0,
  },
  sheetUnit: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 18,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  quickPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.8,
  },
  quickPillText: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 14,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: { flex: 1 },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  previewTitle: {
    fontSize: 17,
    fontWeight: '800',
    flex: 1,
  },
  actionStack: {
    gap: 10,
  },
  hideTodayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    gap: 10,
  },
  hideTodayTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
