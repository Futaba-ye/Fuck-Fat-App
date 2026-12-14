import React, { useMemo } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Bouncy } from '@/motion/Bouncy';
import { estimateActivityLevels } from '@/domain/bmrFormula';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies, radii } from '@/theme/tokens';

interface ActivityLevelPickerProps {
  bmr: number;
  valueText: string;
  onChangeText: (next: string) => void;
  autoFocusInput?: boolean;
}

/**
 * Friendly daily activity-level selector + custom kcal input.
 * Auto-estimates daily TDEE activity burn from the day's BMR while keeping full custom override.
 */
export function ActivityLevelPicker({
  bmr,
  valueText,
  onChangeText,
  autoFocusInput = false,
}: ActivityLevelPickerProps) {
  const { colors } = useAppTheme();
  const levels = useMemo(() => estimateActivityLevels(bmr), [bmr]);

  const numericVal = valueText.trim() === '' ? null : Number(valueText.trim());
  const matchedPresetId =
    numericVal !== null
      ? levels.find((l) => l.estimatedKcal === numericVal)?.id ?? null
      : null;
  const isCustom = numericVal !== null && matchedPresetId === null;

  return (
    <View>
      <Text style={[styles.sectionHint, { color: colors.inkSub }]}>
        按今日活动程度快速预估（基于基础代谢 {bmr.toLocaleString('en-US')} kcal）：
      </Text>

      <View style={styles.levelList}>
        {levels.map((lvl) => {
          const selected = matchedPresetId === lvl.id;
          return (
            <Bouncy
              key={lvl.id}
              onPress={() => onChangeText(String(lvl.estimatedKcal))}
              style={[
                styles.levelRow,
                {
                  backgroundColor: selected ? colors.accent : colors.cardAlt,
                  borderColor: colors.border,
                },
              ]}>
              <Text style={styles.levelEmoji}>{lvl.emoji}</Text>
              <View style={styles.levelTextWrap}>
                <Text
                  style={[
                    styles.levelTitle,
                    { color: colors.ink, fontWeight: selected ? '800' : '700' },
                  ]}>
                  {lvl.title}
                </Text>
                <Text
                  style={[styles.levelDesc, { color: selected ? colors.ink : colors.inkSub }]}
                  numberOfLines={1}>
                  {lvl.desc}
                </Text>
              </View>
              <View
                style={[
                  styles.kcalBadge,
                  {
                    backgroundColor: selected ? colors.card : colors.accentSoft,
                    borderColor: colors.border,
                  },
                ]}>
                <Text style={[styles.kcalBadgeText, { color: colors.ink }]}>
                  +{lvl.estimatedKcal}
                </Text>
              </View>
            </Bouncy>
          );
        })}
      </View>

      {/* Custom manual override input */}
      <View style={styles.customHeader}>
        <Text style={[styles.sectionHint, { color: colors.inkSub, marginBottom: 0 }]}>
          ✏️ 自定义活动消耗（可直接输入或微调上方预估值）
        </Text>
        {isCustom ? (
          <View style={[styles.customPill, { backgroundColor: colors.accent }]}>
            <Text style={[styles.customPillText, { color: colors.ink }]}>自定义</Text>
          </View>
        ) : null}
      </View>

      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: colors.cardAlt,
            borderColor: isCustom ? colors.accentStrong : colors.border,
          },
        ]}>
        <TextInput
          value={valueText}
          onChangeText={(t) => onChangeText(t.replace(/[^\d]/g, ''))}
          placeholder="例如 550（留空则表示未填）"
          placeholderTextColor={colors.inkMuted}
          keyboardType="number-pad"
          autoFocus={autoFocusInput}
          style={[styles.numInput, { color: colors.ink }]}
        />
        <Text style={[styles.unit, { color: colors.ink }]}>kcal</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHint: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  levelList: {
    gap: 7,
    marginBottom: 14,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.8,
    borderRadius: 13,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  levelEmoji: {
    fontSize: 18,
  },
  levelTextWrap: {
    flex: 1,
  },
  levelTitle: {
    fontSize: 13.5,
  },
  levelDesc: {
    fontSize: 11,
    marginTop: 1,
  },
  kcalBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    minWidth: 58,
    alignItems: 'center',
  },
  kcalBadgeText: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 13,
  },
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 6,
  },
  customPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  customPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    borderWidth: 2,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  numInput: {
    fontFamily: fontFamilies.number,
    fontSize: 30,
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
  },
  unit: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 16,
    marginLeft: 6,
  },
});
