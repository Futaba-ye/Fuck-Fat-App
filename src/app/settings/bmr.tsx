import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { PaperBackground } from '@/components/PaperBackground';
import { InkCard } from '@/components/InkCard';
import { PillButton } from '@/components/PillButton';
import { BackIcon } from '@/components/Icons';
import { Bouncy } from '@/motion/Bouncy';
import { triggerHaptic } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies } from '@/theme/tokens';
import { db } from '@/db';
import { useSettingsStore } from '@/stores/settingsStore';
import { todayStr } from '@/domain/dates';
import type { BmrRecord } from '@/domain/types';

export default function BmrSettingsScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const currentBmr = useSettingsStore((s) => s.defaultBmr);
  const setDefaultBmr = useSettingsStore((s) => s.setDefaultBmr);
  const bumpDataVersion = useSettingsStore((s) => s.bumpDataVersion);

  const [bmrInput, setBmrInput] = useState(String(currentBmr));
  const [history, setHistory] = useState<BmrRecord[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void db.getBmrHistory().then((list) => {
      if (active) setHistory(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    const num = Number(bmrInput.trim());
    if (!Number.isFinite(num) || num < 600 || num > 4500) {
      Alert.alert('数值无效', '请输入 600–4500 kcal 之间的基础代谢数值');
      return;
    }
    setSaving(true);
    try {
      const rounded = Math.round(num);
      const today = todayStr();
      await db.setBmrEffective(today, rounded);
      setDefaultBmr(rounded);
      bumpDataVersion();
      const fresh = await db.getBmrHistory();
      setHistory(fresh);
      triggerHaptic('success');
      Alert.alert(
        'BMR 已更新',
        `新基础代谢 ${rounded} kcal 已从今日（${today}）起生效，昨日及以前的历史报告保持原值不变。`
      );
    } finally {
      setSaving(false);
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
          { paddingBottom: Math.max(insets.bottom, 24) + 20 },
        ]}>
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

          <View
            style={[
              styles.noticeBox,
              { backgroundColor: colors.accentSoft, borderColor: colors.border },
            ]}>
            <Text style={[styles.noticeText, { color: colors.ink }]}>
              💡 历史保护机制：每次修改会以「生效日期 = 今天（{todayStr()}）」记入生效历史表。昨天及之前的所有单日热量报告、月历统计都会继续使用当时生效的 BMR，绝不被覆盖。
            </Text>
          </View>

          <PillButton
            label="保存新 BMR"
            variant="primary"
            size="lg"
            loading={saving}
            onPress={() => void handleSave()}
            fullWidth
          />
        </InkCard>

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
              <View>
                <Text style={[styles.histDate, { color: colors.ink }]}>
                  {item.effectiveDate === '2020-01-01'
                    ? '初始默认值'
                    : `${item.effectiveDate} 起生效`}
                </Text>
              </View>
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
    marginBottom: 14,
  },
  bigInput: {
    fontFamily: fontFamilies.number,
    fontSize: 34,
    flex: 1,
    paddingVertical: 0,
  },
  unit: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 16,
  },
  noticeBox: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
  },
  noticeText: {
    fontSize: 12.5,
    lineHeight: 19,
  },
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
