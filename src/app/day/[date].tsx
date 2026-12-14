import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { PaperBackground } from '@/components/PaperBackground';
import { InkCard } from '@/components/InkCard';
import { KcalText } from '@/components/KcalText';
import { EntryRow } from '@/components/EntryRow';
import { PillButton } from '@/components/PillButton';
import { ActivityLevelPicker } from '@/components/ActivityLevelPicker';
import { BackIcon, PencilIcon, PlusIcon, SparkleIcon } from '@/components/Icons';
import { Bouncy } from '@/motion/Bouncy';
import { PopIn } from '@/motion/PopIn';
import { RollingNumber } from '@/motion/RollingNumber';
import { MascotPig } from '@/motion/MascotPig';
import { SlideSheet } from '@/motion/SlideSheet';
import { triggerHaptic } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies } from '@/theme/tokens';
import { db } from '@/db';
import { useSettingsStore } from '@/stores/settingsStore';
import { formatCnMonthDay, todayStr } from '@/domain/dates';
import { MEAL_META } from '@/domain/meals';
import type { DaySummary, FoodEntry } from '@/domain/types';

export default function DailyReportScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const targetDate = typeof date === 'string' && date ? date : todayStr();

  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const dataVersion = useSettingsStore((s) => s.dataVersion);
  const bumpDataVersion = useSettingsStore((s) => s.bumpDataVersion);

  const [summary, setSummary] = useState<DaySummary | null>(null);
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [tdeeSheetOpen, setTdeeSheetOpen] = useState(false);
  const [tdeeDraft, setTdeeDraft] = useState('');

  const handleToggleHideDiff = async (next: boolean) => {
    await db.setDayHideDiff(targetDate, next);
    bumpDataVersion();
    triggerHaptic('light');
  };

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
    await db.setDayActivity(targetDate, num === null ? null : Math.round(num));
    setTdeeSheetOpen(false);
    bumpDataVersion();
    triggerHaptic('success');
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([
        db.getDaySummary(targetDate),
        db.getFoodEntriesByDate(targetDate),
      ]).then(([sum, list]) => {
        if (active) {
          setSummary(sum);
          setEntries(list);
        }
      });
      return () => {
        active = false;
      };
    }, [targetDate])
  );

  useEffect(() => {
    let active = true;
    void Promise.all([
      db.getDaySummary(targetDate),
      db.getFoodEntriesByDate(targetDate),
    ]).then(([sum, list]) => {
      if (active) {
        setSummary(sum);
        setEntries(list);
      }
    });
    return () => {
      active = false;
    };
  }, [targetDate, dataVersion]);

  const diffVal = summary?.diff ?? null;
  const diffColor =
    diffVal === null
      ? colors.inkMuted
      : diffVal < 0
        ? colors.deficit
        : diffVal > 0
          ? colors.surplus
          : colors.ink;

  return (
    <PaperBackground variant="lined">
      {/* Top Navigation Bar */}
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 14) + 6 },
        ]}>
        <Bouncy onPress={() => router.back()}>
          <View style={styles.backWrap}>
            <View
              pointerEvents="none"
              style={[styles.backShadow, { backgroundColor: colors.shadow }]}
            />
            <View
              style={[
                styles.backBtn,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}>
              <BackIcon size={18} color={colors.ink} />
            </View>
          </View>
        </Bouncy>

        <View style={styles.titleWrap}>
          <SparkleIcon size={14} color={colors.ink} fill={colors.accent} />
          <Text style={[styles.title, { color: colors.ink }]}>
            {formatCnMonthDay(targetDate)} 热量报告
          </Text>
          <SparkleIcon size={14} color={colors.ink} fill={colors.accent} />
        </View>

        <Bouncy
          onPress={() =>
            router.push({ pathname: '/entry/new', params: { date: targetDate } })
          }>
          <View
            style={[
              styles.addMini,
              { backgroundColor: colors.accent, borderColor: colors.border },
            ]}>
            <PlusIcon size={16} color={colors.ink} />
          </View>
        </Bouncy>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: Math.max(insets.bottom, 24) + 20 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Hero Daily Summary Card */}
        <PopIn delay={0}>
          <InkCard style={styles.cardGap}>
            <View style={styles.heroWrap}>
              <Text style={[styles.heroLabel, { color: colors.ink }]}>
                {targetDate === todayStr() ? '今日热量差' : '当日热量差'}
              </Text>

              {/* Bright Pink Highlighter Brush Behind Hero Number */}
              <View style={styles.highlighterContainer}>
                <View
                  style={[
                    styles.highlighterStroke,
                    {
                      backgroundColor: summary?.hideDiff
                        ? colors.accentSoft
                        : colors.accent,
                    },
                  ]}
                />
                {summary?.hideDiff ? (
                  <Text style={[styles.heroEmpty, { color: colors.inkSub }]}>
                    已隐藏（消耗待定）
                  </Text>
                ) : diffVal === null ? (
                  <Text style={[styles.heroEmpty, { color: colors.ink }]}>
                    暂无记录
                  </Text>
                ) : (
                  <RollingNumber
                    value={diffVal}
                    signed
                    suffix="kcal"
                    color={diffColor}
                    style={styles.heroNum}
                    suffixStyle={styles.heroUnit}
                  />
                )}
              </View>
              {summary?.hideDiff ? (
                <Text style={[styles.hiddenHint, { color: colors.inkSub }]}>
                  该日已从日历展示和月度统计中排除，饮食记录不受影响
                </Text>
              ) : null}

              <View
                style={[
                  styles.dashedDivider,
                  { borderBottomColor: colors.border },
                ]}
              />

              <View style={styles.twoCol}>
                <View style={styles.colBox}>
                  <Text style={[styles.colLabel, { color: colors.inkSub }]}>
                    总摄入
                  </Text>
                  <KcalText value={summary?.intake ?? 0} size={22} unitSize={13} />
                </View>

                <View style={[styles.vLine, { backgroundColor: colors.border }]} />

                <View style={styles.colBox}>
                  <Text style={[styles.colLabel, { color: colors.inkSub }]}>
                    总消耗
                  </Text>
                  <KcalText value={summary?.burn ?? 0} size={22} unitSize={13} />
                  <Text style={[styles.colSub, { color: colors.inkSub }]}>
                    BMR {summary?.bmr ?? 1450} +{' '}
                    {summary?.activityMissing
                      ? '未填TDEE'
                      : `活动TDEE ${summary?.activity ?? 0}`}
                  </Text>
                </View>
              </View>
            </View>
          </InkCard>
        </PopIn>

        {/* Section 1: Intake Details (chronological meals + interleaved snacks) */}
        <PopIn delay={70}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.underlineWrap}>
              <View
                style={[styles.markerUnderline, { backgroundColor: colors.accent }]}
              />
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                当日摄入明细
              </Text>
            </View>
            <SparkleIcon size={15} color={colors.ink} fill={colors.accentSoft} />
          </View>

          <InkCard style={styles.cardGap}>
            {entries.length === 0 ? (
              <View style={styles.emptyBox}>
                <MascotPig mood="sleep" size={76} />
                <Text style={[styles.emptyTitle, { color: colors.ink }]}>
                  这一天还没有饮食记录哦
                </Text>
                <PillButton
                  label="补记一餐"
                  size="sm"
                  onPress={() =>
                    router.push({
                      pathname: '/entry/new',
                      params: { date: targetDate },
                    })
                  }
                  style={styles.emptyBtn}
                />
              </View>
            ) : (
              entries.map((entry, idx) => (
                <EntryRow
                  key={entry.id}
                  tagLabel={MEAL_META[entry.mealType].label}
                  tagTone={MEAL_META[entry.mealType].tagTone}
                  title={entry.name}
                  subtitle={`${entry.eatenAt}${entry.note ? ` · ${entry.note}` : ''}`}
                  kcal={entry.kcal}
                  showEditIcon
                  showDivider={idx < entries.length - 1}
                  onPress={() => router.push(`/entry/${entry.id}`)}
                />
              ))
            )}
          </InkCard>
        </PopIn>

        {/* Section 2: Burn Composition */}
        <PopIn delay={140}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.underlineWrap}>
              <View
                style={[styles.markerUnderline, { backgroundColor: colors.accent }]}
              />
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                当日消耗构成
              </Text>
            </View>
          </View>

          <InkCard>
            <EntryRow
              tagLabel="基础"
              tagTone="soft"
              title="基础代谢 BMR"
              subtitle="按当日生效的历史 BMR 计算"
              kcal={summary?.bmr ?? 1450}
              showDivider
            />
            <EntryRow
              tagLabel="活动"
              tagTone="primary"
              title="当日活动消耗（TDEE增量）"
              subtitle={
                summary?.activityMissing ? '未填写，点击可补填' : '点击可修改'
              }
              kcal={summary?.activity ?? 0}
              showEditIcon
              showDivider
              onPress={openTdeeSheet}
            />
            <View style={styles.hideToggleRow}>
              <View style={styles.hideToggleLeft}>
                <Text style={[styles.hideToggleTitle, { color: colors.ink }]}>
                  🙈 隐藏当日热量差
                </Text>
                <Text style={[styles.hideToggleSub, { color: colors.inkSub }]}>
                  日历隐藏当日数值，不加入月度统计
                </Text>
              </View>
              <Switch
                value={Boolean(summary?.hideDiff)}
                onValueChange={(v) => void handleToggleHideDiff(v)}
                trackColor={{ false: colors.divider, true: colors.accent }}
                thumbColor={colors.ink}
              />
            </View>
          </InkCard>
        </PopIn>

        <View style={styles.footerAction}>
          <PillButton
            label="补记 / 修改当日餐食"
            variant="soft"
            icon={<PencilIcon size={15} color={colors.ink} />}
            onPress={() =>
              router.push({ pathname: '/entry/new', params: { date: targetDate } })
            }
            fullWidth
          />
        </View>
      </ScrollView>

      <SlideSheet visible={tdeeSheetOpen} onClose={() => setTdeeSheetOpen(false)}>
        <Text style={[styles.sheetTitle, { color: colors.ink }]}>
          填写{formatCnMonthDay(targetDate)}活动消耗（TDEE 增量）
        </Text>
        <Text style={[styles.sheetSub, { color: colors.inkSub }]}>
          总消耗 = 基础代谢 {summary?.bmr ?? 1450} kcal + 当日活动消耗
        </Text>
        <ScrollView
          style={styles.sheetScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <ActivityLevelPicker
            bmr={summary?.bmr ?? 1450}
            valueText={tdeeDraft}
            onChangeText={setTdeeDraft}
          />
        </ScrollView>
        <View style={styles.sheetActions}>
          <PillButton
            label="取消"
            variant="outline"
            onPress={() => setTdeeSheetOpen(false)}
            style={styles.flex1}
            fullWidth
          />
          <PillButton
            label="保存活动消耗"
            variant="primary"
            onPress={() => void handleSaveTdee()}
            style={styles.flex1}
            fullWidth
          />
        </View>
      </SlideSheet>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backWrap: {
    position: 'relative',
    paddingRight: 2,
    paddingBottom: 3,
  },
  backShadow: {
    position: 'absolute',
    top: 3,
    left: 2,
    right: 0,
    bottom: 0,
    borderRadius: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: fontFamilies.comic,
    fontSize: 22,
  },
  addMini: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  cardGap: {
    marginBottom: 18,
  },
  heroWrap: {
    alignItems: 'center',
  },
  heroLabel: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 8,
  },
  highlighterContainer: {
    position: 'relative',
    paddingHorizontal: 22,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  highlighterStroke: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 6,
    bottom: 6,
    borderRadius: 10,
    transform: [{ rotate: '-1.2deg' }],
  },
  heroNum: {
    fontSize: 42,
  },
  heroUnit: {
    fontSize: 24,
  },
  heroEmpty: {
    fontFamily: fontFamilies.comic,
    fontSize: 26,
    paddingVertical: 4,
  },
  dashedDivider: {
    width: '100%',
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    marginVertical: 12,
  },
  twoCol: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  colBox: {
    flex: 1,
    alignItems: 'center',
  },
  vLine: {
    width: 1.4,
    height: 46,
  },
  colLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  colSub: {
    fontSize: 11,
    marginTop: 2,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  underlineWrap: {
    position: 'relative',
    paddingHorizontal: 2,
  },
  markerUnderline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 1,
    height: 8,
    borderRadius: 4,
    opacity: 0.78,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  emptyTitle: {
    fontFamily: fontFamilies.comic,
    fontSize: 16,
    marginTop: 8,
  },
  emptyBtn: {
    marginTop: 12,
  },
  footerAction: {
    marginTop: 14,
  },
  hiddenHint: {
    fontSize: 11.5,
    marginBottom: 4,
    textAlign: 'center',
  },
  hideToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    gap: 10,
  },
  hideToggleLeft: {
    flex: 1,
  },
  hideToggleTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  hideToggleSub: {
    fontSize: 11,
    marginTop: 2,
  },
  sheetTitle: {
    fontFamily: fontFamilies.comic,
    fontSize: 19,
    marginBottom: 4,
  },
  sheetSub: {
    fontSize: 12,
    marginBottom: 10,
  },
  sheetScroll: {
    maxHeight: 380,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  flex1: { flex: 1 },
});
