import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Platform,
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
import { CheckIcon, ChevronRightIcon, PencilIcon, SparkleIcon } from '@/components/Icons';
import { Bouncy } from '@/motion/Bouncy';
import { PopIn } from '@/motion/PopIn';
import { MascotPig } from '@/motion/MascotPig';
import { SlideSheet } from '@/motion/SlideSheet';
import { triggerHaptic } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies, radii } from '@/theme/tokens';
import { db } from '@/db';
import {
  saveAnimationsEnabled,
  saveProfilePatch,
} from '@/db/hydrateSettings';
import { useSettingsStore } from '@/stores/settingsStore';
import {
  formatReminderTime,
  getReminderPermissionStatus,
  openSystemNotificationSettings,
  syncDailyReminder,
  type ReminderPermissionState,
} from '@/services/notifications';

const REMINDER_PRESETS = [
  { label: '午饭 12:30', hour: 12, minute: 30 },
  { label: '晚饭 19:30', hour: 19, minute: 30 },
  { label: '睡前 21:00', hour: 21, minute: 0 },
  { label: '查漏 22:00', hour: 22, minute: 0 },
];

export default function ProfileScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const profile = useSettingsStore((s) => s.profile);
  const defaultBmr = useSettingsStore((s) => s.defaultBmr);
  const animationsEnabled = useSettingsStore((s) => s.animationsEnabled);
  const dataVersion = useSettingsStore((s) => s.dataVersion);
  const showReminderBanner = useSettingsStore((s) => s.showReminderBanner);

  const [recordedDays, setRecordedDays] = useState(0);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [nickDraft, setNickDraft] = useState(profile.nickname);
  const [weightDraft, setWeightDraft] = useState(String(profile.currentWeight));
  const [targetWeightDraft, setTargetWeightDraft] = useState(String(profile.targetWeight));
  const [dailyTargetDraft, setDailyTargetDraft] = useState(String(profile.dailyTarget));

  // Reminder custom time & permission sheet state
  const [reminderSheetOpen, setReminderSheetOpen] = useState(false);
  const [hourDraft, setHourDraft] = useState(profile.reminderHour);
  const [minuteDraft, setMinuteDraft] = useState(profile.reminderMinute);
  const [permState, setPermState] = useState<ReminderPermissionState>('undetermined');
  const [reminderStatusMsg, setReminderStatusMsg] = useState<string | null>(null);
  const [reminderBusy, setReminderBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([
        db.getRecordedDaysCount(),
        getReminderPermissionStatus(),
      ]).then(([cnt, perm]) => {
        if (active) {
          setRecordedDays(cnt);
          setPermState(perm);
        }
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

  const openReminderSheet = async () => {
    setHourDraft(profile.reminderHour);
    setMinuteDraft(profile.reminderMinute);
    setReminderStatusMsg(null);
    const perm = await getReminderPermissionStatus();
    setPermState(perm);
    setReminderSheetOpen(true);
  };

  const handleToggleReminder = async (next: boolean) => {
    setReminderBusy(true);
    try {
      const res = await syncDailyReminder(next, profile.reminderHour, profile.reminderMinute);
      const latestPerm = await getReminderPermissionStatus();
      setPermState(latestPerm);

      if (!res.ok) {
        setReminderStatusMsg(res.message);
        setHourDraft(profile.reminderHour);
        setMinuteDraft(profile.reminderMinute);
        setReminderSheetOpen(true);
        return;
      }

      await saveProfilePatch({ reminderEnabled: next });
      triggerHaptic('success');
      if (next) {
        showReminderBanner(
          `🐷 已开启每日 ${formatReminderTime(profile.reminderHour, profile.reminderMinute)} 提醒`,
          '届时小猪会准时弹窗提醒你记录今日热量差～'
        );
      }
    } finally {
      setReminderBusy(false);
    }
  };

  const handleSaveReminderTime = async () => {
    setReminderBusy(true);
    setReminderStatusMsg(null);
    try {
      const res = await syncDailyReminder(true, hourDraft, minuteDraft);
      const latestPerm = await getReminderPermissionStatus();
      setPermState(latestPerm);

      if (!res.ok) {
        setReminderStatusMsg(res.message);
        return;
      }

      await saveProfilePatch({
        reminderEnabled: true,
        reminderHour: hourDraft,
        reminderMinute: minuteDraft,
      });
      setReminderSheetOpen(false);
      triggerHaptic('success');
      showReminderBanner(
        `⏰ 提醒时间已设为 ${formatReminderTime(hourDraft, minuteDraft)}`,
        '到点时手机会推送提醒，应用内也会弹出可爱小猪通知框！'
      );
    } finally {
      setReminderBusy(false);
    }
  };

  const adjustHour = (delta: number) => {
    setHourDraft((h) => (h + delta + 24) % 24);
  };

  const adjustMinute = (delta: number) => {
    setMinuteDraft((m) => (m + delta + 60) % 60);
  };

  const permLabel =
    permState === 'granted'
      ? '已开启通知权限'
      : permState === 'denied'
        ? '系统通知权限被拒绝'
        : permState === 'web'
          ? '浏览器预览模式（手机端支持系统推送）'
          : '保存时将自动请求手机通知权限';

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
                  内置科学 BMR 计算公式 · 修改仅影响今天及之后记录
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

              <Bouncy
                onPress={() =>
                  Alert.alert(
                    '后续主题',
                    '按当前计划优先打磨樱花粉小猪主题，淡黄与淡绿主题后续版本上线～'
                  )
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

            {/* Daily Reminder with Custom Time Picker Button & Switch */}
            <View
              style={[
                styles.settingRow,
                { borderBottomColor: colors.divider, borderBottomWidth: 1 },
              ]}>
              <Bouncy
                onPress={() => void openReminderSheet()}
                containerStyle={styles.flex1}>
                <View style={styles.settingLeft}>
                  <Text style={styles.rowEmoji}>⏰</Text>
                  <View style={styles.flex1}>
                    <Text style={[styles.rowTitle, { color: colors.ink }]}>
                      每日记录提醒
                    </Text>
                    <View style={styles.reminderTimeLine}>
                      <View
                        style={[
                          styles.timeBadge,
                          { backgroundColor: colors.accentSoft, borderColor: colors.border },
                        ]}>
                        <Text style={[styles.timeBadgeText, { color: colors.ink }]}>
                          {formatReminderTime(profile.reminderHour, profile.reminderMinute)}
                        </Text>
                        <PencilIcon size={11} color={colors.ink} />
                      </View>
                      <Text style={[styles.rowSub, { color: colors.inkSub, marginTop: 0 }]}>
                        点击自定义时间
                      </Text>
                    </View>
                  </View>
                </View>
              </Bouncy>
              <Switch
                value={profile.reminderEnabled}
                disabled={reminderBusy}
                onValueChange={(v) => void handleToggleReminder(v)}
                trackColor={{ false: colors.divider, true: colors.accent }}
                thumbColor={colors.ink}
              />
            </View>

            {/* Animation Toggle: STRICTLY "动画效果" + ON / OFF */}
            <View
              style={[
                styles.settingRow,
                { borderBottomColor: colors.divider, borderBottomWidth: 1 },
              ]}>
              <View style={styles.settingLeft}>
                <Text style={styles.rowEmoji}>✨</Text>
                <View>
                  <Text style={[styles.rowTitle, { color: colors.ink }]}>
                    动画效果
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.inkSub }]}>
                    {animationsEnabled ? '已开启全部界面与弹跳动效' : '已关闭所有界面动效'}
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.onOffWrap,
                  { backgroundColor: colors.accentSoft, borderColor: colors.border },
                ]}>
                <Bouncy
                  onPress={() => void saveAnimationsEnabled(true)}
                  style={[
                    styles.onOffBtn,
                    animationsEnabled && {
                      backgroundColor: colors.accent,
                      borderColor: colors.border,
                      borderWidth: 1.6,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.onOffText,
                      { color: colors.ink, fontWeight: animationsEnabled ? '800' : '600' },
                    ]}>
                    ON
                  </Text>
                </Bouncy>
                <Bouncy
                  onPress={() => void saveAnimationsEnabled(false)}
                  style={[
                    styles.onOffBtn,
                    !animationsEnabled && {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      borderWidth: 1.6,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.onOffText,
                      { color: colors.ink, fontWeight: !animationsEnabled ? '800' : '600' },
                    ]}>
                    OFF
                  </Text>
                </Bouncy>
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

      {/* Custom Reminder Time & Permissions SlideSheet */}
      <SlideSheet
        visible={reminderSheetOpen}
        onClose={() => setReminderSheetOpen(false)}>
        <Text style={[styles.sheetTitle, { color: colors.ink }]}>
          ⏰ 自定义每日提醒时间
        </Text>

        {/* Permission status bar */}
        <View
          style={[
            styles.permBanner,
            {
              backgroundColor:
                permState === 'denied' ? colors.surplusSoft : colors.accentSoft,
              borderColor: permState === 'denied' ? colors.surplus : colors.border,
            },
          ]}>
          <Text style={[styles.permText, { color: colors.ink }]}>
            通知权限：{permLabel}
          </Text>
          {permState === 'denied' && Platform.OS !== 'web' ? (
            <Bouncy
              onPress={() => void openSystemNotificationSettings()}
              style={[styles.permBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.permBtnText, { color: colors.ink }]}>
                去系统设置
              </Text>
            </Bouncy>
          ) : null}
        </View>

        {/* Interactive Hour : Minute Picker */}
        <View style={styles.pickerRow}>
          <View style={styles.pickerCol}>
            <Text style={[styles.pickerUnit, { color: colors.inkSub }]}>小时</Text>
            <View style={styles.stepperRow}>
              <Bouncy
                onPress={() => adjustHour(-1)}
                style={[styles.stepBtn, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
                <Text style={[styles.stepSymbol, { color: colors.ink }]}>−</Text>
              </Bouncy>
              <Text style={[styles.timeBigDigit, { color: colors.ink }]}>
                {String(hourDraft).padStart(2, '0')}
              </Text>
              <Bouncy
                onPress={() => adjustHour(1)}
                style={[styles.stepBtn, { backgroundColor: colors.accent, borderColor: colors.border }]}>
                <Text style={[styles.stepSymbol, { color: colors.ink }]}>+</Text>
              </Bouncy>
            </View>
          </View>

          <Text style={[styles.colonText, { color: colors.ink }]}>:</Text>

          <View style={styles.pickerCol}>
            <Text style={[styles.pickerUnit, { color: colors.inkSub }]}>分钟</Text>
            <View style={styles.stepperRow}>
              <Bouncy
                onPress={() => adjustMinute(-5)}
                style={[styles.stepBtn, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
                <Text style={[styles.stepSymbol, { color: colors.ink }]}>−</Text>
              </Bouncy>
              <Text style={[styles.timeBigDigit, { color: colors.ink }]}>
                {String(minuteDraft).padStart(2, '0')}
              </Text>
              <Bouncy
                onPress={() => adjustMinute(5)}
                style={[styles.stepBtn, { backgroundColor: colors.accent, borderColor: colors.border }]}>
                <Text style={[styles.stepSymbol, { color: colors.ink }]}>+</Text>
              </Bouncy>
            </View>
          </View>
        </View>

        {/* Quick Time Presets */}
        <View style={styles.presetRow}>
          {REMINDER_PRESETS.map((p) => {
            const active = hourDraft === p.hour && minuteDraft === p.minute;
            return (
              <Bouncy
                key={p.label}
                onPress={() => {
                  setHourDraft(p.hour);
                  setMinuteDraft(p.minute);
                }}
                style={[
                  styles.presetChip,
                  {
                    backgroundColor: active ? colors.accent : colors.accentSoft,
                    borderColor: colors.border,
                  },
                ]}>
                <Text style={[styles.presetText, { color: colors.ink }]}>
                  {p.label}
                </Text>
              </Bouncy>
            );
          })}
        </View>

        {reminderStatusMsg ? (
          <View
            style={[
              styles.permBanner,
              { backgroundColor: colors.surplusSoft, borderColor: colors.surplus },
            ]}>
            <Text style={[styles.permText, { color: colors.ink }]}>
              {reminderStatusMsg}
            </Text>
          </View>
        ) : null}

        {/* Preview Animated Notification Toast Button */}
        <PillButton
          label="🔔 预览可爱小猪提醒通知框动画"
          variant="soft"
          size="sm"
          onPress={() => {
            setReminderSheetOpen(false);
            setTimeout(() => {
              showReminderBanner(
                `🐷 ${formatReminderTime(hourDraft, minuteDraft)} 热量记录提醒`,
                '今天的热量差记了吗？花 10 秒补全餐食与 TDEE 吧～'
              );
            }, 220);
          }}
          fullWidth
          style={styles.previewToastBtn}
        />

        <View style={styles.sheetBtnRow}>
          <PillButton
            label="取消"
            variant="outline"
            onPress={() => setReminderSheetOpen(false)}
            style={styles.flex1}
            fullWidth
          />
          <PillButton
            label="保存并开启提醒"
            variant="primary"
            loading={reminderBusy}
            onPress={() => void handleSaveReminderTime()}
            style={styles.flex1}
            fullWidth
          />
        </View>
      </SlideSheet>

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
    gap: 10,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  rowEmoji: {
    fontSize: 17,
  },
  reminderTimeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1.4,
  },
  timeBadgeText: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 13,
  },
  onOffWrap: {
    flexDirection: 'row',
    borderWidth: 1.8,
    borderRadius: radii.pill,
    padding: 2,
    gap: 2,
  },
  onOffBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
    minWidth: 46,
    alignItems: 'center',
  },
  onOffText: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 12.5,
  },
  sheetTitle: {
    fontFamily: fontFamilies.comic,
    fontSize: 20,
    marginBottom: 12,
  },
  permBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 14,
    gap: 8,
  },
  permText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  permBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  permBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 14,
  },
  pickerCol: {
    alignItems: 'center',
  },
  pickerUnit: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepSymbol: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 22,
  },
  timeBigDigit: {
    fontFamily: fontFamilies.number,
    fontSize: 34,
    minWidth: 46,
    textAlign: 'center',
  },
  colonText: {
    fontFamily: fontFamilies.number,
    fontSize: 30,
    marginTop: 20,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.6,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewToastBtn: {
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
