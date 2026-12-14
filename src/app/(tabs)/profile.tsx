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
import { PaperBackground } from '@/components/PaperBackground';
import { InkCard } from '@/components/InkCard';
import { PillButton } from '@/components/PillButton';
import { CheckIcon, ChevronRightIcon, SparkleIcon } from '@/components/Icons';
import { Bouncy } from '@/motion/Bouncy';
import { PopIn } from '@/motion/PopIn';
import { MascotPig } from '@/motion/MascotPig';
import { SlideSheet } from '@/motion/SlideSheet';
import { triggerHaptic, type MotionIntensity } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies, radii } from '@/theme/tokens';
import { db } from '@/db';
import {
  saveMotionIntensity,
  saveProfilePatch,
} from '@/db/hydrateSettings';
import { useSettingsStore } from '@/stores/settingsStore';
import { syncDailyReminder } from '@/services/notifications';

const MOTION_OPTIONS: { value: MotionIntensity; label: string }[] = [
  { value: 'cute', label: '可爱弹跳' },
  { value: 'standard', label: '标准' },
  { value: 'reduced', label: '减少动效' },
];

export default function ProfileScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const profile = useSettingsStore((s) => s.profile);
  const defaultBmr = useSettingsStore((s) => s.defaultBmr);
  const motionIntensity = useSettingsStore((s) => s.motionIntensity);
  const dataVersion = useSettingsStore((s) => s.dataVersion);

  const [recordedDays, setRecordedDays] = useState(0);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [nickDraft, setNickDraft] = useState(profile.nickname);
  const [weightDraft, setWeightDraft] = useState(String(profile.currentWeight));
  const [targetWeightDraft, setTargetWeightDraft] = useState(String(profile.targetWeight));
  const [dailyTargetDraft, setDailyTargetDraft] = useState(String(profile.dailyTarget));

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void db.getRecordedDaysCount().then((cnt) => {
        if (active) setRecordedDays(cnt);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  useEffect(() => {
    let active = true;
    void db.getRecordedDaysCount().then((cnt) => {
      if (active) setRecordedDays(cnt);
    });
    return () => {
      active = false;
    };
  }, [dataVersion]);

  const openProfileEditor = () => {
    setNickDraft(profile.nickname);
    setWeightDraft(String(profile.currentWeight));
    setTargetWeightDraft(String(profile.targetWeight));
    setDailyTargetDraft(String(profile.dailyTarget));
    setEditProfileOpen(true);
  };

  const handleSaveProfile = async () => {
    const cw = Number(weightDraft);
    const tw = Number(targetWeightDraft);
    const dt = Number(dailyTargetDraft);
    await saveProfilePatch({
      nickname: nickDraft.trim() || '小猪猪减脂中',
      currentWeight: Number.isFinite(cw) && cw > 20 && cw < 300 ? cw : profile.currentWeight,
      targetWeight: Number.isFinite(tw) && tw > 20 && tw < 300 ? tw : profile.targetWeight,
      dailyTarget: Number.isFinite(dt) && dt >= -2000 && dt <= 2000 ? Math.round(dt) : profile.dailyTarget,
    });
    setEditProfileOpen(false);
    triggerHaptic('success');
  };

  const handleToggleReminder = async (next: boolean) => {
    const res = await syncDailyReminder(next, profile.reminderHour, profile.reminderMinute);
    if (!res.ok) {
      Alert.alert('无法开启提醒', res.message ?? '请检查系统通知权限');
      return;
    }
    await saveProfilePatch({ reminderEnabled: next });
    triggerHaptic('light');
    if (res.message) {
      Alert.alert('每日提醒', res.message);
    }
  };

  return (
    <PaperBackground variant="plain">
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top, 14) + 10, paddingBottom: 32 },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Top Profile Header Card with Pink Corner Washi Tape */}
        <PopIn delay={0}>
          <View style={styles.profileCardWrap}>
            <InkCard style={styles.cardGap}>
              <Bouncy onPress={openProfileEditor}>
                <View style={styles.profileTop}>
                  <MascotPig mood="avatar" size={76} />
                  <View style={styles.profileInfo}>
                    <Text style={[styles.nickname, { color: colors.ink }]}>
                      {profile.nickname}
                    </Text>
                    <View
                      style={[
                        styles.daysPill,
                        { backgroundColor: colors.accent, borderColor: colors.border },
                      ]}>
                      <Text style={[styles.daysPillText, { color: colors.ink }]}>
                        已坚持记录 {recordedDays} 天
                      </Text>
                    </View>
                  </View>
                </View>
              </Bouncy>

              <View
                style={[styles.dashedLine, { borderBottomColor: colors.border }]}
              />

              <Bouncy onPress={openProfileEditor}>
                <View style={styles.metricsRow}>
                  <View style={styles.metricCol}>
                    <Text style={[styles.metricLabel, { color: colors.inkSub }]}>
                      当前体重
                    </Text>
                    <Text style={[styles.metricValue, { color: colors.ink }]}>
                      {profile.currentWeight.toFixed(1)} kg
                    </Text>
                  </View>
                  <View style={[styles.metricDiv, { backgroundColor: colors.divider }]} />
                  <View style={styles.metricCol}>
                    <Text style={[styles.metricLabel, { color: colors.inkSub }]}>
                      目标体重
                    </Text>
                    <Text style={[styles.metricValue, { color: colors.ink }]}>
                      {profile.targetWeight.toFixed(1)} kg
                    </Text>
                  </View>
                  <View style={[styles.metricDiv, { backgroundColor: colors.divider }]} />
                  <View style={styles.metricCol}>
                    <Text style={[styles.metricLabel, { color: colors.inkSub }]}>
                      每日目标
                    </Text>
                    <Text style={[styles.metricValue, { color: colors.ink }]}>
                      {profile.dailyTarget} kcal
                    </Text>
                  </View>
                </View>
              </Bouncy>
            </InkCard>

            {/* Cute diagonal pink washi tape sticker */}
            <View
              pointerEvents="none"
              style={[
                styles.washiTape,
                { backgroundColor: colors.accent, borderColor: colors.border },
              ]}
            />
          </View>
        </PopIn>

        {/* Metabolism Parameters Card */}
        <PopIn delay={60}>
          <InkCard style={styles.cardGap}>
            <View style={styles.sectionHead}>
              <SparkleIcon size={17} color={colors.ink} fill={colors.accent} />
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                热量参数设置
              </Text>
            </View>

            <Bouncy onPress={() => router.push('/settings/bmr')}>
              <View
                style={[
                  styles.bmrHighlight,
                  { backgroundColor: colors.accentSoft },
                ]}>
                <View style={styles.bmrRowTop}>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>
                    默认基础代谢（BMR）
                  </Text>
                  <View style={styles.rowRight}>
                    <Text style={[styles.bmrVal, { color: colors.ink }]}>
                      {defaultBmr.toLocaleString('en-US')} kcal
                    </Text>
                    <ChevronRightIcon size={17} color={colors.inkSub} />
                  </View>
                </View>
                <Text style={[styles.bmrHelper, { color: colors.inkSub }]}>
                  注：修改后仅影响今天及之后的记录，不影响历史数据
                </Text>
              </View>
            </Bouncy>

            <Bouncy onPress={openProfileEditor}>
              <View style={styles.paramRow}>
                <Text style={[styles.rowTitle, { color: colors.ink }]}>
                  每日热量差目标
                </Text>
                <View style={styles.rowRight}>
                  <Text style={[styles.bmrVal, { color: colors.ink }]}>
                    {profile.dailyTarget} kcal
                  </Text>
                  <ChevronRightIcon size={17} color={colors.inkSub} />
                </View>
              </View>
            </Bouncy>
          </InkCard>
        </PopIn>

        {/* Paper Theme Card (Pink Active; Yellow / Green Deferred) */}
        <PopIn delay={110}>
          <InkCard style={styles.cardGap}>
            <View style={styles.sectionHead}>
              <Text style={styles.emojiIcon}>🎨</Text>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                纸张主题风格
              </Text>
            </View>

            <View style={styles.themeRow}>
              {/* Active Pink Piggy Theme */}
              <View
                style={[
                  styles.themeCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderWidth: 2.2,
                  },
                ]}>
                <View style={[styles.swatchBox, { backgroundColor: '#FFEDF1' }]}>
                  <View
                    style={[
                      styles.miniCard,
                      { borderColor: colors.border, backgroundColor: '#FFFBFD' },
                    ]}>
                    <View style={[styles.miniDot, { backgroundColor: '#FF96AC' }]} />
                    <View style={[styles.miniBar, { backgroundColor: '#FF96AC' }]} />
                  </View>
                  <View
                    style={[
                      styles.checkCircle,
                      { backgroundColor: colors.accent, borderColor: colors.border },
                    ]}>
                    <CheckIcon size={12} color={colors.ink} />
                  </View>
                </View>
                <Text style={[styles.themeTitle, { color: colors.ink }]}>
                  樱花粉纸张风
                </Text>
              </View>

              {/* Deferred Yellow / Green Theme */}
              <Bouncy
                onPress={() =>
                  Alert.alert('后续主题', '按当前计划优先打磨樱花粉小猪主题，淡黄与淡绿主题后续版本上线～')
                }
                containerStyle={styles.flex1}
                style={styles.flex1}>
                <View
                  style={[
                    styles.themeCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.divider,
                      borderWidth: 1.6,
                      opacity: 0.72,
                    },
                  ]}>
                  <View style={[styles.swatchBox, { backgroundColor: '#EDF7EA' }]}>
                    <View
                      style={[
                        styles.miniCard,
                        { borderColor: '#5F7563', backgroundColor: '#FFFBEF' },
                      ]}>
                      <View style={[styles.miniDot, { backgroundColor: '#86D4A7' }]} />
                      <View style={[styles.miniBar, { backgroundColor: '#FFD83B' }]} />
                    </View>
                  </View>
                  <Text style={[styles.themeSubTitle, { color: colors.inkSub }]}>
                    淡黄 / 淡绿（暂缓）
                  </Text>
                </View>
              </Bouncy>
            </View>
          </InkCard>
        </PopIn>

        {/* General Settings Card */}
        <PopIn delay={160}>
          <InkCard>
            <View style={styles.sectionHead}>
              <Text style={styles.emojiIcon}>⚙️</Text>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                常规设置
              </Text>
            </View>

            {/* Daily Reminder */}
            <View
              style={[
                styles.settingRow,
                { borderBottomColor: colors.divider, borderBottomWidth: 1 },
              ]}>
              <View style={styles.settingLeft}>
                <Text style={styles.rowEmoji}>⏰</Text>
                <View>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>
                    每日记录提醒
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.inkSub }]}>
                    每天 {String(profile.reminderHour).padStart(2, '0')}:
                    {String(profile.reminderMinute).padStart(2, '0')} 提醒记录
                  </Text>
                </View>
              </View>
              <Switch
                value={profile.reminderEnabled}
                onValueChange={(v) => void handleToggleReminder(v)}
                trackColor={{ false: colors.divider, true: colors.accent }}
                thumbColor={colors.ink}
              />
            </View>

            {/* Motion Intensity Selector */}
            <View
              style={[
                styles.settingRowCol,
                { borderBottomColor: colors.divider, borderBottomWidth: 1 },
              ]}>
              <View style={styles.settingLeft}>
                <Text style={styles.rowEmoji}>✨</Text>
                <Text style={[styles.rowTitle, { color: colors.ink }]}>
                  动效强度（Telegram 可爱弹跳）
                </Text>
              </View>
              <View style={styles.motionChips}>
                {MOTION_OPTIONS.map((opt) => {
                  const active = motionIntensity === opt.value;
                  return (
                    <Bouncy
                      key={opt.value}
                      onPress={() => void saveMotionIntensity(opt.value)}
                      style={[
                        styles.motionChip,
                        {
                          backgroundColor: active ? colors.accent : colors.accentSoft,
                          borderColor: colors.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.motionChipText,
                          { color: colors.ink, fontWeight: active ? '800' : '600' },
                        ]}>
                        {opt.label}
                      </Text>
                    </Bouncy>
                  );
                })}
              </View>
            </View>

            {/* AI Provider Config */}
            <Bouncy onPress={() => router.push('/settings/ai')}>
              <View
                style={[
                  styles.settingRow,
                  { borderBottomColor: colors.divider, borderBottomWidth: 1 },
                ]}>
                <View style={styles.settingLeft}>
                  <Text style={styles.rowEmoji}>📸</Text>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>
                    AI 拍照识图与模型配置
                  </Text>
                </View>
                <ChevronRightIcon size={18} color={colors.inkSub} />
              </View>
            </Bouncy>

            {/* Export / Import Data */}
            <Bouncy onPress={() => router.push('/settings/data')}>
              <View
                style={[
                  styles.settingRow,
                  { borderBottomColor: colors.divider, borderBottomWidth: 1 },
                ]}>
                <View style={styles.settingLeft}>
                  <Text style={styles.rowEmoji}>📤</Text>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>
                    数据导出、导入与示例体验
                  </Text>
                </View>
                <ChevronRightIcon size={18} color={colors.inkSub} />
              </View>
            </Bouncy>

            {/* About */}
            <Bouncy
              onPress={() =>
                Alert.alert(
                  '关于热量差日记 v1.0',
                  '离线 SQLite 本地存储 · OpenAI 兼容视觉识图 · Google Noto 可爱小猪主题。祝你开心吃、稳步瘦！'
                )
              }>
              <View style={[styles.settingRow, { paddingBottom: 2 }]}>
                <View style={styles.settingLeft}>
                  <Text style={styles.rowEmoji}>ℹ️</Text>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>
                    关于热量差日记
                  </Text>
                </View>
                <ChevronRightIcon size={18} color={colors.inkSub} />
              </View>
            </Bouncy>
          </InkCard>
        </PopIn>
      </ScrollView>

      {/* Edit Profile & Goal Bottom Sheet */}
      <SlideSheet
        visible={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}>
        <Text style={[styles.sheetTitle, { color: colors.ink }]}>
          编辑个人信息与目标
        </Text>

        <Text style={[styles.fieldLabel, { color: colors.inkSub }]}>昵称</Text>
        <TextInput
          value={nickDraft}
          onChangeText={setNickDraft}
          style={[
            styles.sheetInput,
            { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
          ]}
        />

        <View style={styles.twoInputs}>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: colors.inkSub }]}>
              当前体重 (kg)
            </Text>
            <TextInput
              value={weightDraft}
              onChangeText={setWeightDraft}
              keyboardType="decimal-pad"
              style={[
                styles.sheetInput,
                { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
              ]}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: colors.inkSub }]}>
              目标体重 (kg)
            </Text>
            <TextInput
              value={targetWeightDraft}
              onChangeText={setTargetWeightDraft}
              keyboardType="decimal-pad"
              style={[
                styles.sheetInput,
                { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
              ]}
            />
          </View>
        </View>

        <Text style={[styles.fieldLabel, { color: colors.inkSub }]}>
          每日热量差目标（kcal，减脂建议填负数如 -400）
        </Text>
        <TextInput
          value={dailyTargetDraft}
          onChangeText={setDailyTargetDraft}
          keyboardType="numbers-and-punctuation"
          style={[
            styles.sheetInput,
            { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
          ]}
        />

        <View style={styles.sheetBtnRow}>
          <PillButton
            label="取消"
            variant="outline"
            onPress={() => setEditProfileOpen(false)}
            style={styles.flex1}
            fullWidth
          />
          <PillButton
            label="保存信息"
            variant="primary"
            onPress={() => void handleSaveProfile()}
            style={styles.flex1}
            fullWidth
          />
        </View>
      </SlideSheet>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 16,
  },
  profileCardWrap: {
    position: 'relative',
  },
  washiTape: {
    position: 'absolute',
    top: 4,
    right: -6,
    width: 66,
    height: 18,
    borderWidth: 1.8,
    borderRadius: 3,
    transform: [{ rotate: '38deg' }],
  },
  cardGap: {
    marginBottom: 14,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileInfo: {
    flex: 1,
    alignItems: 'flex-start',
  },
  nickname: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  daysPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1.8,
  },
  daysPillText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  dashedLine: {
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    marginVertical: 14,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
  },
  metricDiv: {
    width: 1,
    height: 32,
  },
  metricLabel: {
    fontSize: 12,
    marginBottom: 3,
  },
  metricValue: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 17,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  emojiIcon: {
    fontSize: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  bmrHighlight: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  bmrRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bmrVal: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 16,
  },
  bmrHelper: {
    fontSize: 11.5,
    marginTop: 4,
  },
  paramRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: { flex: 1 },
  themeCard: {
    flex: 1,
    borderRadius: 14,
    padding: 8,
    alignItems: 'center',
  },
  swatchBox: {
    width: '100%',
    height: 62,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 6,
  },
  miniCard: {
    width: 72,
    height: 40,
    borderRadius: 8,
    borderWidth: 1.5,
    padding: 6,
    justifyContent: 'space-between',
  },
  miniDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  miniBar: {
    width: 38,
    height: 5,
    borderRadius: 3,
  },
  checkCircle: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  themeSubTitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  settingRowCol: {
    paddingVertical: 12,
    gap: 8,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowEmoji: {
    fontSize: 17,
  },
  motionChips: {
    flexDirection: 'row',
    gap: 8,
    paddingLeft: 26,
  },
  motionChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1.6,
  },
  motionChipText: {
    fontSize: 12,
  },
  sheetTitle: {
    fontFamily: fontFamilies.comic,
    fontSize: 20,
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 5,
  },
  sheetInput: {
    borderWidth: 1.8,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  twoInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  sheetBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
});
