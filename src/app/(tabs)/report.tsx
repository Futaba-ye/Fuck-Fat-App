import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { PaperBackground } from '@/components/PaperBackground';
import { InkCard } from '@/components/InkCard';
import { PillButton } from '@/components/PillButton';
import { SparkleIcon } from '@/components/Icons';
import { DeficitBarChart, type BarDatum } from '@/components/DeficitBarChart';
import { Bouncy } from '@/motion/Bouncy';
import { PopIn } from '@/motion/PopIn';
import { MascotPig } from '@/motion/MascotPig';
import { SparkleBurst } from '@/motion/SparkleBurst';
import { triggerHaptic } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies, radii } from '@/theme/tokens';
import { db } from '@/db';
import { useSettingsStore } from '@/stores/settingsStore';
import {
  currentMonthStr,
  getMonthDateStrings,
  getRecentDateStrings,
  getWeekdayShortCn,
  todayStr,
} from '@/domain/dates';
import type { DaySummary, SavedAiReport } from '@/domain/types';
import { generateAiCalorieReport } from '@/ai/client';
import { getAiApiKey } from '@/ai/secretStore';

export default function AiReportScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const dataVersion = useSettingsStore((s) => s.dataVersion);
  const dailyTarget = useSettingsStore((s) => s.profile.dailyTarget);
  const aiSettings = useSettingsStore((s) => s.ai);

  const [rangeType, setRangeType] = useState<'week' | 'month'>('week');
  const [summaries, setSummaries] = useState<DaySummary[]>([]);
  const [cachedReport, setCachedReport] = useState<SavedAiReport | null>(null);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sparkleKey, setSparkleKey] = useState(0);

  const targetDates = useMemo(() => {
    if (rangeType === 'week') {
      return getRecentDateStrings(7, todayStr());
    }
    return getMonthDateStrings(currentMonthStr());
  }, [rangeType]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([
        db.getRangeDaySummaries(targetDates),
        db.getLatestAiReport(rangeType),
      ]).then(([sumList, latest]) => {
        if (active) {
          setSummaries(sumList);
          setCachedReport(latest);
        }
      });
      return () => {
        active = false;
      };
    }, [targetDates, rangeType])
  );

  useEffect(() => {
    let active = true;
    void Promise.all([
      db.getRangeDaySummaries(targetDates),
      db.getLatestAiReport(rangeType),
    ]).then(([sumList, latest]) => {
      if (active) {
        setSummaries(sumList);
        setCachedReport(latest);
      }
    });
    return () => {
      active = false;
    };
  }, [targetDates, rangeType, dataVersion]);

  const recordedDays = useMemo(
    () => summaries.filter((d) => d.diff !== null),
    [summaries]
  );

  const avgDiff = useMemo(() => {
    if (recordedDays.length === 0) return 0;
    const total = recordedDays.reduce((s, d) => s + (d.diff ?? 0), 0);
    return Math.round(total / recordedDays.length);
  }, [recordedDays]);

  const chartData: BarDatum[] = useMemo(() => {
    if (rangeType === 'week') {
      return summaries.map((d) => ({
        label: getWeekdayShortCn(d.date),
        value: d.diff,
      }));
    }
    // For monthly view, bucket into 4–5 weekly averages so bars stay super readable
    const buckets: BarDatum[] = [];
    for (let i = 0; i < summaries.length; i += 7) {
      const slice = summaries.slice(i, i + 7).filter((d) => d.diff !== null);
      const weekIdx = Math.floor(i / 7) + 1;
      const avg =
        slice.length > 0
          ? Math.round(slice.reduce((s, d) => s + (d.diff ?? 0), 0) / slice.length)
          : null;
      buckets.push({ label: `第${weekIdx}周`, value: avg });
    }
    return buckets;
  }, [rangeType, summaries]);

  const handleScanReport = async () => {
    setErrorMsg(null);
    if (recordedDays.length === 0) {
      setErrorMsg('当前周期内还没有热量记录哦，先去记几顿饭再来让小猪扫描吧～');
      return;
    }

    const apiKey = await getAiApiKey();
    if (!apiKey.trim()) {
      setErrorMsg('尚未配置 AI API Key，请先到「我的 → AI 模型配置」填写密钥后即可开启智能诊断。');
      return;
    }

    setScanning(true);
    try {
      const startDate = targetDates[0];
      const endDate = targetDates[targetDates.length - 1];
      const entries = await db.getFoodEntriesInRange(startDate, endDate);
      const rangeLabel = rangeType === 'week' ? '近7日' : '本月';

      const content = await generateAiCalorieReport(
        {
          baseURL: aiSettings.baseURL,
          apiKey,
          model: aiSettings.textModel,
        },
        rangeLabel,
        dailyTarget,
        summaries,
        entries
      );

      const saved = await db.saveAiReport({
        rangeType,
        startDate,
        endDate,
        score: content.score,
        content,
      });

      setCachedReport(saved);
      setSparkleKey((k) => k + 1);
      triggerHaptic('success');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '生成 AI 报告失败，请稍后重试'
      );
      triggerHaptic('warning');
    } finally {
      setScanning(false);
    }
  };

  return (
    <PaperBackground variant="dotted">
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top, 14) + 8, paddingBottom: 32 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Header Bar */}
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.ink }]}>热量报告</Text>
            <SparkleIcon size={17} color={colors.ink} fill={colors.accent} />
          </View>

          {/* Segmented Toggle: 本周 / 本月 */}
          <View style={styles.segOuter}>
            <View
              pointerEvents="none"
              style={[styles.segShadow, { backgroundColor: colors.shadow }]}
            />
            <View
              style={[
                styles.segWrap,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}>
              <Bouncy
                onPress={() => setRangeType('week')}
                style={[
                  styles.segBtn,
                  rangeType === 'week' && {
                    backgroundColor: colors.accent,
                    borderColor: colors.border,
                    borderWidth: 1.8,
                  },
                ]}>
                <Text style={[styles.segText, { color: colors.ink }]}>本周</Text>
              </Bouncy>
              <Bouncy
                onPress={() => setRangeType('month')}
                style={[
                  styles.segBtn,
                  rangeType === 'month' && {
                    backgroundColor: colors.accent,
                    borderColor: colors.border,
                    borderWidth: 1.8,
                  },
                ]}>
                <Text style={[styles.segText, { color: colors.ink }]}>本月</Text>
              </Bouncy>
            </View>
          </View>
        </View>

        {/* Trend Bar Chart Card */}
        <PopIn delay={0}>
          <InkCard style={styles.cardGap}>
            <View style={styles.chartHeader}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                {rangeType === 'week' ? '近7日热量差趋势' : '本月每周日均趋势'}
              </Text>
              <View style={[styles.avgPill, { backgroundColor: colors.accent }]}>
                <Text style={[styles.avgPillText, { color: colors.ink }]}>
                  日均 {recordedDays.length === 0 ? '--' : `${avgDiff > 0 ? '+' : ''}${avgDiff} kcal`}
                </Text>
              </View>
            </View>
            <DeficitBarChart data={chartData} />
          </InkCard>
        </PopIn>

        {/* AI Nutritionist Piggy Diagnosis Card */}
        <PopIn delay={70}>
          <InkCard style={styles.cardGap}>
            <View style={styles.aiHeader}>
              <SparkleBurst trigger={sparkleKey} />
              <View style={styles.aiTitleGroup}>
                <MascotPig mood="think" size={56} />
                <Text style={[styles.aiTitle, { color: colors.ink }]}>
                  AI 热量扫描诊断
                </Text>
              </View>
              {cachedReport ? (
                <View style={[styles.scorePill, { backgroundColor: colors.accent }]}>
                  <Text style={[styles.scoreText, { color: colors.ink }]}>
                    综合评分 {cachedReport.score}分
                  </Text>
                </View>
              ) : null}
            </View>

            {scanning ? (
              <View style={styles.scanningBox}>
                <MascotPig mood="think" size={84} />
                <Text style={[styles.scanningTitle, { color: colors.ink }]}>
                  戴眼镜的小猪正在翻看你的饭碗…
                </Text>
                <Text style={[styles.scanningSub, { color: colors.inkSub }]}>
                  正在分析热量缺口节奏与每餐营养搭配
                </Text>
              </View>
            ) : cachedReport && cachedReport.content.items.length > 0 ? (
              <View style={styles.adviceList}>
                {cachedReport.content.items.map((item, idx) => {
                  const bg =
                    item.type === 'good'
                      ? colors.deficitSoft
                      : item.type === 'warn'
                        ? colors.accentSoft
                        : colors.infoSoft;
                  const emoji =
                    item.type === 'good' ? '✅' : item.type === 'warn' ? '⚠️' : '💡';
                  return (
                    <PopIn key={`${item.title}-${idx}`} delay={idx * 70}>
                      <View
                        style={[
                          styles.adviceCard,
                          { backgroundColor: bg, borderColor: colors.border },
                        ]}>
                        <Text style={[styles.adviceText, { color: colors.ink }]}>
                          <Text style={styles.adviceBold}>
                            {emoji} {item.title}：
                          </Text>
                          {item.content}
                        </Text>
                      </View>
                    </PopIn>
                  );
                })}
                <Text style={[styles.cacheNote, { color: colors.inkSub }]}>
                  上次扫描周期：{cachedReport.startDate} ~ {cachedReport.endDate}（已本地缓存）
                </Text>
              </View>
            ) : (
              <View style={styles.emptyReport}>
                <Text style={[styles.emptyReportTitle, { color: colors.ink }]}>
                  还没有生成过 {rangeType === 'week' ? '本周' : '本月'} AI 诊断
                </Text>
                <Text style={[styles.emptyReportSub, { color: colors.inkSub }]}>
                  点击下方按钮，让小猪营养师扫描你的热量记录并给出个性化建议～
                </Text>
              </View>
            )}

            {errorMsg ? (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: colors.surplusSoft, borderColor: colors.surplus },
                ]}>
                <Text style={[styles.errorText, { color: colors.ink }]}>
                  {errorMsg}
                </Text>
                {errorMsg.includes('API Key') ? (
                  <Bouncy
                    onPress={() => router.push('/settings/ai')}
                    style={styles.goAiBtn}>
                    <Text style={[styles.goAiText, { color: colors.accentStrong }]}>
                      前往配置 AI 模型 →
                    </Text>
                  </Bouncy>
                ) : null}
              </View>
            ) : null}
          </InkCard>
        </PopIn>

        {/* Full-Width CTA Button */}
        <PopIn delay={130}>
          <PillButton
            label={scanning ? 'AI 正在分析中...' : '重新扫描记录，生成最新AI建议'}
            variant="primary"
            size="lg"
            icon={<SparkleIcon size={17} color={colors.ink} fill={colors.white} />}
            loading={scanning}
            onPress={() => void handleScanReport()}
            fullWidth
          />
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: fontFamilies.comic,
    fontSize: 28,
  },
  segOuter: {
    position: 'relative',
    paddingRight: 2,
    paddingBottom: 3,
  },
  segShadow: {
    position: 'absolute',
    top: 3,
    left: 2,
    right: 0,
    bottom: 0,
    borderRadius: radii.pill,
  },
  segWrap: {
    flexDirection: 'row',
    borderWidth: 2,
    borderRadius: radii.pill,
    padding: 2,
  },
  segBtn: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  segText: {
    fontSize: 13,
    fontWeight: '800',
  },
  cardGap: {
    marginBottom: 14,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  avgPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  avgPillText: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 13,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    position: 'relative',
  },
  aiTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  aiTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  scorePill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  scoreText: {
    fontSize: 12,
    fontWeight: '800',
  },
  scanningBox: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  scanningTitle: {
    fontFamily: fontFamilies.comic,
    fontSize: 17,
    marginTop: 8,
  },
  scanningSub: {
    fontSize: 12,
    marginTop: 4,
  },
  adviceList: {
    gap: 10,
  },
  adviceCard: {
    borderWidth: 1.6,
    borderRadius: 14,
    padding: 12,
  },
  adviceText: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  adviceBold: {
    fontWeight: '800',
  },
  cacheNote: {
    fontSize: 11,
    textAlign: 'right',
    marginTop: 2,
  },
  emptyReport: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  emptyReportTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptyReportSub: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
    lineHeight: 18,
  },
  errorBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  errorText: {
    fontSize: 12,
    lineHeight: 18,
  },
  goAiBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  goAiText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
