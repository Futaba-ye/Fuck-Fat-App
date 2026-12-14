import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { PaperBackground } from '@/components/PaperBackground';
import { InkCard } from '@/components/InkCard';
import { PillButton } from '@/components/PillButton';
import { BackIcon, SparkleIcon } from '@/components/Icons';
import { Bouncy } from '@/motion/Bouncy';
import { RollingNumber } from '@/motion/RollingNumber';
import { triggerHaptic } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies, radii } from '@/theme/tokens';
import { db } from '@/db';
import { saveProfilePatch } from '@/db/hydrateSettings';
import { useSettingsStore, type Gender } from '@/stores/settingsStore';
import { calculateBmr } from '@/domain/bmrFormula';
import { todayStr } from '@/domain/dates';
import type { BmrRecord } from '@/domain/types';

export default function BmrSettingsScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const currentBmr = useSettingsStore((s) => s.defaultBmr);
  const profile = useSettingsStore((s) => s.profile);
  const setDefaultBmr = useSettingsStore((s) => s.setDefaultBmr);
  const bumpDataVersion = useSettingsStore((s) => s.bumpDataVersion);

  const [bmrInput, setBmrInput] = useState(String(currentBmr));
  const [history, setHistory] = useState<BmrRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // BMR Calculator inputs (pre-populated from user profile)
  const [gender, setGender] = useState<Gender>(profile.gender);
  const [ageText, setAgeText] = useState(String(profile.age));
  const [heightText, setHeightText] = useState(String(profile.heightCm));
  const [weightText, setWeightText] = useState(String(profile.currentWeight));
  const [bodyFatText, setBodyFatText] = useState(
    profile.bodyFatPct !== null ? String(profile.bodyFatPct) : ''
  );

  useEffect(() => {
    let active = true;
    void db.getBmrHistory().then((list) => {
      if (active) setHistory(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const calcResult = useMemo(() => {
    const age = Number(ageText);
    const heightCm = Number(heightText);
    const weightKg = Number(weightText);
    const bf = bodyFatText.trim() === '' ? null : Number(bodyFatText);
    return calculateBmr({
      gender,
      age,
      heightCm,
      weightKg,
      bodyFatPct: bf,
    });
  }, [gender, ageText, heightText, weightText, bodyFatText]);

  const commitBmrValue = async (targetNum: number) => {
    if (!Number.isFinite(targetNum) || targetNum < 600 || targetNum > 4500) {
      setStatusMsg('请输入 600–4500 kcal 之间的基础代谢数值');
      return;
    }
    setSaving(true);
    setStatusMsg(null);
    try {
      const rounded = Math.round(targetNum);
      const today = todayStr();
      await db.setBmrEffective(today, rounded);
      setDefaultBmr(rounded);
      bumpDataVersion();
      const fresh = await db.getBmrHistory();
      setHistory(fresh);
      setBmrInput(String(rounded));
      triggerHaptic('success');
      setStatusMsg(
        `✅ 已更新为 ${rounded} kcal（从今日 ${today} 起生效，昨日及历史记录不受影响）`
      );
    } finally {
      setSaving(false);
    }
  };

  const persistCalculatorProfile = async () => {
    const age = Number(ageText);
    const heightCm = Number(heightText);
    const weightKg = Number(weightText);
    const bf = bodyFatText.trim() === '' ? null : Number(bodyFatText);
    await saveProfilePatch({
      gender,
      age: Number.isFinite(age) && age >= 10 && age <= 110 ? Math.round(age) : profile.age,
      heightCm:
        Number.isFinite(heightCm) && heightCm >= 100 && heightCm <= 240
          ? heightCm
          : profile.heightCm,
      currentWeight:
        Number.isFinite(weightKg) && weightKg >= 25 && weightKg <= 260
          ? weightKg
          : profile.currentWeight,
      bodyFatPct:
        bf !== null && Number.isFinite(bf) && bf >= 5 && bf <= 60 ? bf : null,
    });
  };

  const handleApplyCalculated = async (alsoSave: boolean) => {
    if (!calcResult) {
      setStatusMsg('请先填写有效的年龄、身高和体重数据');
      return;
    }
    await persistCalculatorProfile();
    setBmrInput(String(calcResult.recommended));
    if (alsoSave) {
      await commitBmrValue(calcResult.recommended);
    } else {
      triggerHaptic('light');
      setStatusMsg(`已将推荐值 ${calcResult.recommended} kcal 填入上方，确认后点击保存即可`);
    }
  };

  return (
    <PaperBackground variant="lined">
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 14) + 6 },
        ]}>
        <Bouncy onPress={() => router.back()}>
          <View
            style={[
              styles.backBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <BackIcon size={18} color={colors.ink} />
          </View>
        </Bouncy>
        <Text style={[styles.title, { color: colors.ink }]}>基础代谢 BMR 设置</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: Math.max(insets.bottom, 24) + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {/* Current BMR Editor Card */}
        <InkCard style={styles.cardGap}>
          <Text style={[styles.label, { color: colors.inkSub }]}>
            当前默认基础代谢（从今日起生效）
          </Text>
          <View
            style={[
              styles.inputRow,
              { backgroundColor: colors.cardAlt, borderColor: colors.border },
            ]}>
            <TextInput
              value={bmrInput}
              onChangeText={(t) => setBmrInput(t.replace(/[^\d]/g, ''))}
              keyboardType="number-pad"
              style={[styles.bigInput, { color: colors.ink }]}
            />
            <Text style={[styles.unit, { color: colors.ink }]}>kcal / 天</Text>
          </View>

          {statusMsg ? (
            <View
              style={[
                styles.statusBox,
                {
                  backgroundColor: statusMsg.startsWith('✅')
                    ? colors.deficitSoft
                    : colors.accentSoft,
                  borderColor: statusMsg.startsWith('✅')
                    ? colors.deficit
                    : colors.border,
                },
              ]}>
              <Text style={[styles.statusText, { color: colors.ink }]}>
                {statusMsg}
              </Text>
            </View>
          ) : null}

          <View
            style={[
              styles.noticeBox,
              { backgroundColor: colors.accentSoft, borderColor: colors.border },
            ]}>
            <Text style={[styles.noticeText, { color: colors.ink }]}>
              💡 修改后仅以「生效日期 = 今天（{todayStr()}）」记入生效历史，昨日及之前的所有历史热量报告保持原值不变。
            </Text>
          </View>

          <PillButton
            label="保存当前 BMR"
            variant="primary"
            size="lg"
            loading={saving}
            onPress={() => void commitBmrValue(Number(bmrInput.trim()))}
            fullWidth
          />
        </InkCard>

        {/* Scientific BMR Calculator Card */}
        <InkCard style={styles.cardGap}>
          <View style={styles.calcHead}>
            <SparkleIcon size={17} color={colors.ink} fill={colors.accent} />
            <Text style={[styles.sectionTitle, { color: colors.ink, marginBottom: 0 }]}>
              科学 BMR 推荐计算器
            </Text>
          </View>
          <Text style={[styles.calcSub, { color: colors.inkSub }]}>
            默认采用营养学公认最准的 Mifflin-St Jeor 公式；填写体脂率后自动升级为 Katch-McArdle 公式。
          </Text>

          {/* Gender chips */}
          <View style={styles.genderRow}>
            <Bouncy
              onPress={() => setGender('female')}
              containerStyle={styles.flex1}
              style={[
                styles.genderChip,
                {
                  backgroundColor: gender === 'female' ? colors.accent : colors.cardAlt,
                  borderColor: colors.border,
                },
              ]}>
              <Text style={[styles.genderText, { color: colors.ink }]}>
                👧 女生
              </Text>
            </Bouncy>
            <Bouncy
              onPress={() => setGender('male')}
              containerStyle={styles.flex1}
              style={[
                styles.genderChip,
                {
                  backgroundColor: gender === 'male' ? colors.accent : colors.cardAlt,
                  borderColor: colors.border,
                },
              ]}>
              <Text style={[styles.genderText, { color: colors.ink }]}>
                👦 男生
              </Text>
            </Bouncy>
          </View>

          {/* Age / Height / Weight */}
          <View style={styles.tripleRow}>
            <View style={styles.flex1}>
              <Text style={[styles.miniLabel, { color: colors.inkSub }]}>年龄 (岁)</Text>
              <TextInput
                value={ageText}
                onChangeText={(t) => setAgeText(t.replace(/[^\d]/g, ''))}
                keyboardType="number-pad"
                placeholder="24"
                placeholderTextColor={colors.inkMuted}
                style={[
                  styles.miniInput,
                  { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
                ]}
              />
            </View>
            <View style={styles.flex1}>
              <Text style={[styles.miniLabel, { color: colors.inkSub }]}>身高 (cm)</Text>
              <TextInput
                value={heightText}
                onChangeText={(t) => setHeightText(t.replace(/[^\d.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder="165"
                placeholderTextColor={colors.inkMuted}
                style={[
                  styles.miniInput,
                  { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
                ]}
              />
            </View>
            <View style={styles.flex1}>
              <Text style={[styles.miniLabel, { color: colors.inkSub }]}>体重 (kg)</Text>
              <TextInput
                value={weightText}
                onChangeText={(t) => setWeightText(t.replace(/[^\d.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder="64.5"
                placeholderTextColor={colors.inkMuted}
                style={[
                  styles.miniInput,
                  { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
                ]}
              />
            </View>
          </View>

          {/* Optional body fat % */}
          <View style={styles.bfRow}>
            <Text style={[styles.miniLabel, { color: colors.inkSub }]}>
              体脂率 %（选填，例如 24；健身人群填了更准）
            </Text>
            <TextInput
              value={bodyFatText}
              onChangeText={(t) => setBodyFatText(t.replace(/[^\d.]/g, ''))}
              keyboardType="decimal-pad"
              placeholder="不填则使用 Mifflin-St Jeor 公式"
              placeholderTextColor={colors.inkMuted}
              style={[
                styles.miniInput,
                { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
              ]}
            />
          </View>

          {/* Live Calculated Output Box */}
          {calcResult ? (
            <View
              style={[
                styles.resultBox,
                { backgroundColor: colors.accentSoft, borderColor: colors.border },
              ]}>
              <Text style={[styles.resultFormulaTag, { color: colors.inkSub }]}>
                推荐公式：{calcResult.recommendedFormula}
              </Text>
              <View style={styles.resultNumRow}>
                <RollingNumber
                  value={calcResult.recommended}
                  suffix="kcal / 天"
                  color={colors.ink}
                  style={styles.resultBigNum}
                  suffixStyle={styles.resultUnit}
                />
              </View>
              <Text style={[styles.formulaExpr, { color: colors.inkSub }]}>
                算式：{calcResult.formulaExpression}
              </Text>
              <Text style={[styles.compareLine, { color: colors.inkSub }]}>
                对照参考：Mifflin {calcResult.mifflin} kcal · Harris-Benedict {calcResult.harris} kcal
                {calcResult.katch !== null ? ` · Katch ${calcResult.katch} kcal` : ''}
              </Text>

              <View style={styles.calcBtnRow}>
                <PillButton
                  label="填入上方"
                  variant="outline"
                  size="sm"
                  onPress={() => void handleApplyCalculated(false)}
                  style={styles.flex1}
                  fullWidth
                />
                <PillButton
                  label="一键应用并保存"
                  variant="primary"
                  size="sm"
                  onPress={() => void handleApplyCalculated(true)}
                  style={styles.flex1}
                  fullWidth
                />
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.resultBox,
                { backgroundColor: colors.cardAlt, borderColor: colors.divider },
              ]}>
              <Text style={[styles.calcSub, { color: colors.inkSub, marginBottom: 0 }]}>
                填写合理的年龄（10–110）、身高（100–240cm）、体重（25–260kg）即可自动算出准确 BMR。
              </Text>
            </View>
          )}
        </InkCard>

        {/* BMR Effective History */}
        <InkCard>
          <Text style={[styles.sectionTitle, { color: colors.ink }]}>
            BMR 生效历史记录
          </Text>
          {history.map((item, idx) => (
            <View
              key={item.id}
              style={[
                styles.histRow,
                idx < history.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.divider,
                  borderStyle: 'dashed',
                },
              ]}>
              <Text style={[styles.histDate, { color: colors.ink }]}>
                {item.effectiveDate === '2020-01-01'
                  ? '初始默认值'
                  : `${item.effectiveDate} 起生效`}
              </Text>
              <Text style={[styles.histVal, { color: colors.ink }]}>
                {item.bmr.toLocaleString('en-US')} kcal
              </Text>
            </View>
          ))}
        </InkCard>
      </ScrollView>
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
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fontFamilies.comic,
    fontSize: 21,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  cardGap: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    borderWidth: 2,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  bigInput: {
    fontFamily: fontFamilies.number,
    fontSize: 34,
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
  },
  unit: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 16,
  },
  statusBox: {
    borderWidth: 1.6,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  noticeBox: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
  },
  noticeText: {
    fontSize: 12,
    lineHeight: 18,
  },
  calcHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  calcSub: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  genderChip: {
    borderWidth: 2,
    borderRadius: radii.pill,
    paddingVertical: 8,
    alignItems: 'center',
  },
  genderText: {
    fontSize: 14,
    fontWeight: '800',
  },
  tripleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  bfRow: {
    marginBottom: 12,
  },
  miniLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginBottom: 4,
  },
  miniInput: {
    borderWidth: 1.8,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    fontWeight: '700',
  },
  resultBox: {
    borderWidth: 1.8,
    borderRadius: 14,
    padding: 12,
  },
  resultFormulaTag: {
    fontSize: 12,
    fontWeight: '700',
  },
  resultNumRow: {
    marginVertical: 4,
  },
  resultBigNum: {
    fontSize: 32,
  },
  resultUnit: {
    fontSize: 15,
  },
  formulaExpr: {
    fontSize: 11.5,
    marginBottom: 4,
  },
  compareLine: {
    fontSize: 11,
    marginBottom: 12,
  },
  calcBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: { flex: 1 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
  },
  histDate: {
    fontSize: 14,
    fontWeight: '600',
  },
  histVal: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 17,
  },
});
