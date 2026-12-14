import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { PaperBackground } from './PaperBackground';
import { InkCard } from './InkCard';
import { PillButton } from './PillButton';
import {
  CameraIcon,
  ClockIcon,
  GalleryIcon,
  PencilIcon,
  SparkleIcon,
  TrashIcon,
} from './Icons';
import { Bouncy } from '@/motion/Bouncy';
import { MascotPig } from '@/motion/MascotPig';
import { SparkleBurst } from '@/motion/SparkleBurst';
import { SlideSheet } from '@/motion/SlideSheet';
import { triggerHaptic, useMotionEnabled } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies, radii } from '@/theme/tokens';
import { db } from '@/db';
import { useSettingsStore } from '@/stores/settingsStore';
import {
  defaultMealByTime,
  defaultTimeForMeal,
  MEAL_LIST,
  MEAL_META,
  normalizeTimeInput,
} from '@/domain/meals';
import { currentTimeStr, formatCnMonthDay, todayStr } from '@/domain/dates';
import type { AiFoodScanResult, FoodEntry, MealType } from '@/domain/types';
import { prepareMealImage } from '@/ai/imagePrep';
import { scanFoodPhoto } from '@/ai/client';
import { getAiApiKey } from '@/ai/secretStore';

interface EntryFormProps {
  existingEntry?: FoodEntry | null;
  initialDate?: string;
  initialMode?: 'intake' | 'burn';
}

const ACTIVITY_PRESETS = [
  { label: '散步 30 分', kcal: 150 },
  { label: '日常通勤', kcal: 300 },
  { label: '力量训练', kcal: 280 },
  { label: '慢跑 5km', kcal: 380 },
  { label: '高强度运动', kcal: 550 },
];

export function EntryForm({
  existingEntry,
  initialDate,
  initialMode = 'intake',
}: EntryFormProps) {
  const { colors } = useAppTheme();
  const { enabled: animationsEnabled } = useMotionEnabled();
  const insets = useSafeAreaInsets();
  const aiSettings = useSettingsStore((s) => s.ai);
  const bumpDataVersion = useSettingsStore((s) => s.bumpDataVersion);

  const isEdit = Boolean(existingEntry);
  const targetDate = existingEntry?.date ?? initialDate ?? todayStr();

  const [mode, setMode] = useState<'intake' | 'burn'>(isEdit ? 'intake' : initialMode);
  const [mealType, setMealType] = useState<MealType>(
    existingEntry?.mealType ?? defaultMealByTime()
  );
  const [name, setName] = useState(existingEntry?.name ?? '');
  const [kcalText, setKcalText] = useState(
    existingEntry ? String(existingEntry.kcal) : ''
  );
  const [eatenAt, setEatenAt] = useState(
    existingEntry?.eatenAt ?? currentTimeStr()
  );
  const [note, setNote] = useState(existingEntry?.note ?? '');
  const [photoUri, setPhotoUri] = useState<string | null>(
    existingEntry?.photoUri ?? null
  );

  // AI scanning state
  const [scanning, setScanning] = useState(false);
  const [aiResult, setAiResult] = useState<AiFoodScanResult | null>(null);
  const [aiFilledName, setAiFilledName] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [sparkleTrigger, setSparkleTrigger] = useState(0);

  // Burn (TDEE incremental activity) state
  const [activityText, setActivityText] = useState('');
  const [dayBmr, setDayBmr] = useState(1450);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Scanning laser animation
  const scanLineY = useSharedValue(0);
  const bracketScale = useSharedValue(1);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [bmr, log] = await Promise.all([
        db.getBmrForDate(targetDate),
        db.getDayLog(targetDate),
      ]);
      if (!mounted) return;
      setDayBmr(bmr);
      if (log?.activityKcal !== null && log?.activityKcal !== undefined) {
        setActivityText(String(log.activityKcal));
      }
    })();
    return () => {
      mounted = false;
    };
  }, [targetDate]);

  useEffect(() => {
    cancelAnimation(scanLineY);
    cancelAnimation(bracketScale);
    if (scanning && animationsEnabled) {
      scanLineY.set(
        withRepeat(
          withSequence(
            withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
            withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          false
        )
      );
      bracketScale.set(
        withRepeat(
          withSequence(
            withTiming(1.05, { duration: 600 }),
            withTiming(0.97, { duration: 600 })
          ),
          -1,
          true
        )
      );
    } else {
      scanLineY.set(0);
      bracketScale.set(1);
    }
  }, [scanning, animationsEnabled, scanLineY, bracketScale]);

  const scanLineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: scanLineY.value * 165 }],
    opacity: scanning ? 0.9 : 0,
  }));

  const bracketAnim = useAnimatedStyle(() => ({
    transform: [{ scale: bracketScale.value }],
  }));

  const handleSelectMeal = (nextMeal: MealType) => {
    setMealType(nextMeal);
    if (!isEdit && targetDate !== todayStr()) {
      setEatenAt(defaultTimeForMeal(nextMeal));
    }
  };

  const handlePickOrCapture = async (fromCamera: boolean) => {
    setAiError(null);
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('需要相机权限', '请在系统设置中允许访问相机后再拍照识别');
          return;
        }
      }

      const pickerResult = fromCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.85,
            base64: Platform.OS === 'web',
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.85,
            base64: Platform.OS === 'web',
          });

      if (pickerResult.canceled || !pickerResult.assets?.[0]) {
        return;
      }

      const asset = pickerResult.assets[0];
      const prepared = await prepareMealImage(asset.uri, asset.base64);
      setPhotoUri(prepared.thumbnailUri);

      // Check API Key before scanning
      const apiKey = await getAiApiKey();
      if (!apiKey.trim()) {
        setAiError('尚未配置 AI API Key，照片已保存，请手动填写热量或前往「我的 → AI 配置」开启自动识图。');
        return;
      }

      setScanning(true);
      try {
        const result = await scanFoodPhoto(
          {
            baseURL: aiSettings.baseURL,
            apiKey,
            model: aiSettings.visionModel,
          },
          prepared.dataUri,
          mealType,
          name
        );

        setAiResult(result);
        if (!name.trim()) {
          setName(result.dishName);
          setAiFilledName(true);
        }
        setKcalText(String(result.totalKcal));
        setSparkleTrigger((t) => t + 1);
        triggerHaptic('success');
      } catch (err) {
        setAiError(
          err instanceof Error
            ? `AI 识别失败：${err.message}（不影响手动填写保存）`
            : 'AI 识别失败，请手动填写热量'
        );
        triggerHaptic('warning');
      } finally {
        setScanning(false);
      }
    } catch (err) {
      Alert.alert(
        '获取图片失败',
        err instanceof Error ? err.message : '请检查相机或相册权限'
      );
    }
  };

  const handleSave = async () => {
    if (saving) return;

    if (mode === 'burn') {
      const val = Number(activityText.trim());
      if (activityText.trim() !== '' && (!Number.isFinite(val) || val < 0 || val > 8000)) {
        Alert.alert('数值无效', '请输入 0–8000 之间的活动消耗热量');
        return;
      }
      setSaving(true);
      try {
        await db.setDayActivity(
          targetDate,
          activityText.trim() === '' ? null : Math.round(val)
        );
        bumpDataVersion();
        triggerHaptic('success');
        router.back();
      } finally {
        setSaving(false);
      }
      return;
    }

    const kcalNum = Number(kcalText.trim());
    if (!kcalText.trim() || !Number.isFinite(kcalNum) || kcalNum < 0 || kcalNum > 9999) {
      Alert.alert('请填写热量', '请输入有效热量数值（0–9999 kcal）');
      return;
    }

    const finalName = name.trim() || `${MEAL_META[mealType].label}餐食`;
    const finalTime = normalizeTimeInput(eatenAt, currentTimeStr());
    const source = aiResult
      ? Math.round(kcalNum) === aiResult.totalKcal
        ? 'ai'
        : 'ai_edited'
      : existingEntry?.source ?? 'manual';

    setSaving(true);
    try {
      if (existingEntry) {
        await db.updateFoodEntry(existingEntry.id, {
          mealType,
          eatenAt: finalTime,
          name: finalName,
          kcal: Math.round(kcalNum),
          note: note.trim() || null,
          photoUri,
          source,
          aiKcal: aiResult?.totalKcal ?? existingEntry.aiKcal ?? null,
          aiRaw: aiResult ? JSON.stringify(aiResult) : existingEntry.aiRaw ?? null,
        });
      } else {
        await db.createFoodEntry({
          date: targetDate,
          mealType,
          eatenAt: finalTime,
          name: finalName,
          kcal: Math.round(kcalNum),
          note: note.trim() || null,
          photoUri,
          source,
          aiKcal: aiResult?.totalKcal ?? null,
          aiRaw: aiResult ? JSON.stringify(aiResult) : null,
        });
      }
      bumpDataVersion();
      triggerHaptic('success');
      router.back();
    } finally {
      setSaving(false);
    }
  };

  const handleSplitItems = async () => {
    if (!aiResult || aiResult.items.length < 2 || saving) return;
    setSaving(true);
    try {
      const finalTime = normalizeTimeInput(eatenAt, currentTimeStr());
      for (const item of aiResult.items) {
        await db.createFoodEntry({
          date: targetDate,
          mealType,
          eatenAt: finalTime,
          name: item.name,
          kcal: item.kcal,
          note: item.portion ? `AI 拆分 · ${item.portion}` : note.trim() || null,
          photoUri,
          source: 'ai',
          aiKcal: item.kcal,
          aiRaw: JSON.stringify(aiResult),
        });
      }
      bumpDataVersion();
      triggerHaptic('success');
      router.back();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!existingEntry) return;
    triggerHaptic('warning');
    setConfirmDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!existingEntry) return;
    setConfirmDeleteOpen(false);
    await db.deleteFoodEntry(existingEntry.id);
    bumpDataVersion();
    triggerHaptic('warning');
    router.back();
  };

  return (
    <PaperBackground variant="grid">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        {/* Top Modal Header */}
        <View
          style={[
            styles.header,
            {
              paddingTop: Math.max(insets.top, 14) + 6,
              borderBottomColor: colors.divider,
              backgroundColor: colors.paper,
            },
          ]}>
          <Bouncy onPress={() => router.back()} style={styles.cancelBtn}>
            <Text style={[styles.cancelText, { color: colors.ink }]}>取消</Text>
          </Bouncy>
          <View style={styles.titleCenter}>
            <Text style={[styles.headerTitle, { color: colors.ink }]}>
              {isEdit ? '编辑记录' : '记一笔热量'}
            </Text>
            {targetDate !== todayStr() ? (
              <Text style={[styles.dateSub, { color: colors.inkSub }]}>
                补记 {formatCnMonthDay(targetDate)}
              </Text>
            ) : null}
          </View>
          <PillButton
            label="保存记录"
            size="sm"
            onPress={handleSave}
            loading={saving}
          />
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: Math.max(insets.bottom, 24) + 20 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Mode Toggle: 记摄入 vs 记消耗 (TDEE) */}
          {!isEdit ? (
            <View style={styles.toggleOuter}>
              <View
                style={[
                  styles.toggleShadow,
                  { backgroundColor: colors.shadow },
                ]}
              />
              <View
                style={[
                  styles.toggleBar,
                  {
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.border,
                  },
                ]}>
                <Bouncy
                  onPress={() => setMode('intake')}
                  containerStyle={styles.flex}
                  style={[
                    styles.toggleItem,
                    mode === 'intake' && {
                      backgroundColor: colors.accent,
                      borderColor: colors.border,
                      borderWidth: 2,
                    },
                  ]}>
                  <Text style={[styles.toggleLabel, { color: colors.ink }]}>
                    🍱 记摄入
                  </Text>
                </Bouncy>
                <Bouncy
                  onPress={() => setMode('burn')}
                  containerStyle={styles.flex}
                  style={[
                    styles.toggleItem,
                    mode === 'burn' && {
                      backgroundColor: colors.accent,
                      borderColor: colors.border,
                      borderWidth: 2,
                    },
                  ]}>
                  <Text style={[styles.toggleLabel, { color: colors.ink }]}>
                    🏃 记消耗 (TDEE)
                  </Text>
                </Bouncy>
              </View>
            </View>
          ) : null}

          {mode === 'burn' ? (
            /* TDEE Activity Burn Editor */
            <InkCard style={styles.sectionCard}>
              <Text style={[styles.fieldLabel, { color: colors.inkSub }]}>
                当日基础代谢 BMR（可在设置修改）
              </Text>
              <Text style={[styles.bmrHint, { color: colors.ink }]}>
                {dayBmr.toLocaleString('en-US')} kcal
              </Text>

              <Text style={[styles.fieldLabel, { color: colors.inkSub, marginTop: 14 }]}>
                当日活动消耗 · TDEE 增量（kcal）
              </Text>
              <View
                style={[
                  styles.kcalInputRow,
                  { borderColor: colors.border, backgroundColor: colors.cardAlt },
                ]}>
                <TextInput
                  value={activityText}
                  onChangeText={(t) => setActivityText(t.replace(/[^\d]/g, ''))}
                  placeholder="例如 550"
                  placeholderTextColor={colors.inkMuted}
                  keyboardType="number-pad"
                  style={[styles.bigKcalInput, { color: colors.ink }]}
                />
                <Text style={[styles.kcalUnit, { color: colors.ink }]}>kcal</Text>
              </View>

              <Text style={[styles.fieldLabel, { color: colors.inkSub, marginTop: 14 }]}>
                快捷填入常见活动量：
              </Text>
              <View style={styles.presetWrap}>
                {ACTIVITY_PRESETS.map((p) => (
                  <Bouncy
                    key={p.label}
                    onPress={() => setActivityText(String(p.kcal))}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: colors.accentSoft,
                        borderColor: colors.border,
                      },
                    ]}>
                    <Text style={[styles.presetText, { color: colors.ink }]}>
                      {p.label} · {p.kcal}
                    </Text>
                  </Bouncy>
                ))}
              </View>
            </InkCard>
          ) : (
            /* Intake Meal Composer + Camera AI Scan */
            <>
              {/* Meal Category Chips */}
              <View style={styles.mealRow}>
                <Text style={[styles.mealRowLabel, { color: colors.ink }]}>
                  选择餐次：
                </Text>
                <View style={styles.mealChips}>
                  {MEAL_LIST.map((m) => {
                    const selected = mealType === m.type;
                    return (
                      <Bouncy
                        key={m.type}
                        onPress={() => handleSelectMeal(m.type)}
                        containerStyle={styles.flex}
                        style={[
                          styles.mealChip,
                          {
                            backgroundColor: selected ? colors.accent : colors.card,
                            borderColor: colors.border,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.mealChipText,
                            { color: colors.ink, fontWeight: selected ? '800' : '600' },
                          ]}>
                          {m.label}
                        </Text>
                      </Bouncy>
                    );
                  })}
                </View>
              </View>

              {/* Dish Name & Editable Calorie Card */}
              <InkCard style={styles.sectionCard}>
                <Text style={[styles.fieldLabel, { color: colors.inkSub }]}>
                  菜品名称（选填，拍照后可自动识别）
                </Text>
                <View
                  style={[
                    styles.nameInputBox,
                    { borderColor: colors.border, backgroundColor: colors.white },
                  ]}>
                  <TextInput
                    value={name}
                    onChangeText={(t) => {
                      setName(t);
                      setAiFilledName(false);
                    }}
                    placeholder="如：照烧鸡腿糙米饭"
                    placeholderTextColor={colors.inkMuted}
                    style={[styles.nameInput, { color: colors.ink }]}
                  />
                  {aiFilledName ? (
                    <View
                      style={[
                        styles.aiTag,
                        { backgroundColor: colors.accent },
                      ]}>
                      <SparkleIcon size={12} color={colors.ink} fill={colors.white} />
                      <Text style={[styles.aiTagText, { color: colors.ink }]}>
                        AI已自动填充
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text style={[styles.fieldLabel, { color: colors.inkSub, marginTop: 14 }]}>
                  热量估算（可随时手动微调）
                </Text>
                <View style={styles.kcalRow}>
                  <View style={styles.kcalLeft}>
                    <TextInput
                      value={kcalText}
                      onChangeText={(t) => setKcalText(t.replace(/[^\d]/g, ''))}
                      placeholder="0"
                      placeholderTextColor={colors.inkMuted}
                      keyboardType="number-pad"
                      style={[styles.bigKcalInput, { color: colors.ink }]}
                    />
                    <Text style={[styles.kcalUnit, { color: colors.ink }]}>kcal</Text>
                  </View>
                  <View
                    style={[
                      styles.tweakBadge,
                      { backgroundColor: colors.accentSoft },
                    ]}>
                    <PencilIcon size={13} color={colors.ink} />
                    <Text style={[styles.tweakText, { color: colors.ink }]}>
                      点击微调
                    </Text>
                  </View>
                </View>
              </InkCard>

              {/* Camera & AI Food Scanner Card */}
              <InkCard style={styles.sectionCard}>
                <View style={styles.previewWrap}>
                  <SparkleBurst trigger={sparkleTrigger} />

                  <View
                    style={[
                      styles.photoFrame,
                      {
                        backgroundColor: colors.cardAlt,
                        borderColor: colors.border,
                      },
                    ]}>
                    {photoUri ? (
                      <Image
                        source={{ uri: photoUri }}
                        style={styles.photoImg}
                        contentFit="cover"
                      />
                    ) : (
                      <View style={styles.placeholderBox}>
                        <MascotPig mood={scanning ? 'think' : 'idle'} size={78} />
                        <Text style={[styles.placeholderTitle, { color: colors.ink }]}>
                          拍一张食物照片，小猪帮你算热量
                        </Text>
                        <Text style={[styles.placeholderSub, { color: colors.inkSub }]}>
                          自动识别菜名并估算热量，支持手动微调
                        </Text>
                      </View>
                    )}

                    {/* 4 Cute Pink Comic Viewfinder Corners */}
                    <Animated.View
                      pointerEvents="none"
                      style={[styles.bracketsOverlay, bracketAnim]}>
                      <View
                        style={[
                          styles.corner,
                          styles.cornerTL,
                          { borderColor: colors.accent },
                        ]}
                      />
                      <View
                        style={[
                          styles.corner,
                          styles.cornerTR,
                          { borderColor: colors.accent },
                        ]}
                      />
                      <View
                        style={[
                          styles.corner,
                          styles.cornerBL,
                          { borderColor: colors.accent },
                        ]}
                      />
                      <View
                        style={[
                          styles.corner,
                          styles.cornerBR,
                          { borderColor: colors.accent },
                        ]}
                      />
                    </Animated.View>

                    {/* Animated Scan Line while AI is analyzing */}
                    {scanning ? (
                      <>
                        <Animated.View
                          pointerEvents="none"
                          style={[
                            styles.scanLine,
                            { backgroundColor: colors.accent },
                            scanLineStyle,
                          ]}
                        />
                        <View
                          style={[
                            styles.scanOverlayPill,
                            {
                              backgroundColor: colors.card,
                              borderColor: colors.border,
                            },
                          ]}>
                          <MascotPig mood="think" size={34} />
                          <Text style={[styles.scanOverlayText, { color: colors.ink }]}>
                            小猪正在仔细识别菜品热量…
                          </Text>
                        </View>
                      </>
                    ) : null}

                    {/* Floating AI Completion Badge */}
                    {!scanning && aiResult ? (
                      <View
                        style={[
                          styles.aiDoneBadge,
                          {
                            backgroundColor: colors.accent,
                            borderColor: colors.border,
                          },
                        ]}>
                        <SparkleIcon size={14} color={colors.ink} fill={colors.white} />
                        <Text
                          style={[styles.aiDoneText, { color: colors.ink }]}
                          numberOfLines={1}>
                          AI识别完成：{aiResult.dishName} · 约 {aiResult.totalKcal} kcal
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Multi-dish breakdown + optional split action */}
                  {aiResult && aiResult.items.length > 1 ? (
                    <View
                      style={[
                        styles.multiBox,
                        {
                          backgroundColor: colors.accentSoft,
                          borderColor: colors.border,
                        },
                      ]}>
                      <Text style={[styles.multiTitle, { color: colors.ink }]}>
                        识别到 {aiResult.items.length} 道食物（默认合并保存）：
                      </Text>
                      {aiResult.items.map((it, idx) => (
                        <Text
                          key={`${it.name}-${idx}`}
                          style={[styles.multiItem, { color: colors.inkSub }]}>
                          • {it.name}
                          {it.portion ? `（${it.portion}）` : ''}：{it.kcal} kcal
                        </Text>
                      ))}
                      <PillButton
                        label="拆分为多条分别记录"
                        variant="outline"
                        size="sm"
                        onPress={handleSplitItems}
                        style={styles.splitBtn}
                      />
                    </View>
                  ) : null}

                  {aiError ? (
                    <View
                      style={[
                        styles.errorBanner,
                        {
                          backgroundColor: colors.surplusSoft,
                          borderColor: colors.surplus,
                        },
                      ]}>
                      <Text style={[styles.errorText, { color: colors.ink }]}>
                        {aiError}
                      </Text>
                      {aiError.includes('API Key') ? (
                        <Bouncy
                          onPress={() => router.push('/settings/ai')}
                          style={styles.goAiBtn}>
                          <Text style={[styles.goAiText, { color: colors.accentStrong }]}>
                            去配置 AI 模型 →
                          </Text>
                        </Bouncy>
                      ) : null}
                    </View>
                  ) : null}

                  {/* Two side-by-side Camera / Album buttons */}
                  <View style={styles.cameraBtnRow}>
                    <PillButton
                      label="拍照识别"
                      variant="primary"
                      icon={<CameraIcon size={18} color={colors.ink} />}
                      onPress={() => void handlePickOrCapture(true)}
                      disabled={scanning}
                      style={styles.halfBtn}
                      fullWidth
                    />
                    <PillButton
                      label="相册选图"
                      variant="soft"
                      icon={<GalleryIcon size={18} color={colors.ink} />}
                      onPress={() => void handlePickOrCapture(false)}
                      disabled={scanning}
                      style={styles.halfBtn}
                      fullWidth
                    />
                  </View>
                </View>
              </InkCard>

              {/* Time Insertion & Note Section */}
              <View style={styles.timeRow}>
                <ClockIcon size={16} color={colors.ink} />
                <Text style={[styles.timeLabel, { color: colors.ink }]}>
                  插入时间：
                </Text>
                <TextInput
                  value={eatenAt}
                  onChangeText={setEatenAt}
                  placeholder="12:25"
                  placeholderTextColor={colors.inkMuted}
                  style={[
                    styles.timeInput,
                    {
                      color: colors.ink,
                      borderColor: colors.border,
                      backgroundColor: colors.card,
                    },
                  ]}
                  maxLength={5}
                />
                <Text style={[styles.timePeriod, { color: colors.inkSub }]}>
                  （{MEAL_META[mealType].periodLabel} · 决定列表排序）
                </Text>
              </View>

              <View
                style={[
                  styles.noteBox,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.card,
                  },
                ]}>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="备忘：少放了一半酱汁、只吃了半碗饭..."
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.noteInput, { color: colors.ink }]}
                  multiline
                />
              </View>

              {isEdit ? (
                <PillButton
                  label="删除这条记录"
                  variant="danger"
                  icon={<TrashIcon size={17} color={colors.danger} />}
                  onPress={handleDelete}
                  fullWidth
                  style={styles.deleteBtn}
                />
              ) : null}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <SlideSheet
        visible={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}>
        <Text style={[styles.confirmTitle, { color: colors.danger }]}>
          确认删除这条记录？
        </Text>
        <Text style={[styles.confirmDesc, { color: colors.inkSub }]}>
          将删除「{existingEntry?.name}」（{existingEntry?.kcal} kcal），删除后无法恢复。
        </Text>
        <View style={styles.cameraBtnRow}>
          <PillButton
            label="取消"
            variant="outline"
            onPress={() => setConfirmDeleteOpen(false)}
            style={styles.halfBtn}
            fullWidth
          />
          <PillButton
            label="确认删除"
            variant="danger"
            onPress={() => void handleConfirmDelete()}
            style={styles.halfBtn}
            fullWidth
          />
        </View>
      </SlideSheet>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1.5,
  },
  cancelBtn: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
  },
  titleCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: fontFamilies.comic,
    fontSize: 22,
  },
  dateSub: {
    fontSize: 11,
    marginTop: 1,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  toggleOuter: {
    position: 'relative',
    paddingRight: 2,
    paddingBottom: 3,
    marginBottom: 14,
  },
  toggleShadow: {
    position: 'absolute',
    top: 3,
    left: 2,
    right: 0,
    bottom: 0,
    borderRadius: radii.pill,
  },
  toggleBar: {
    flexDirection: 'row',
    borderWidth: 2,
    borderRadius: radii.pill,
    padding: 3,
  },
  toggleItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  mealRowLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginRight: 6,
  },
  mealChips: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
  },
  mealChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 2,
    alignItems: 'center',
  },
  mealChipText: {
    fontSize: 13,
  },
  sectionCard: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  nameInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.8,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  nameInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    paddingVertical: 2,
  },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.pill,
    gap: 4,
  },
  aiTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  kcalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kcalLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flex: 1,
  },
  kcalInputRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    borderWidth: 1.8,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  bigKcalInput: {
    fontFamily: fontFamilies.number,
    fontSize: 34,
    width: 110,
    paddingVertical: 0,
  },
  kcalUnit: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 18,
    marginLeft: 4,
  },
  tweakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  tweakText: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewWrap: {
    position: 'relative',
  },
  photoFrame: {
    height: 210,
    borderRadius: 14,
    borderWidth: 1.8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  placeholderBox: {
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  placeholderTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
  placeholderSub: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  bracketsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    margin: 14,
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderWidth: 3.5,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 8,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 8,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 8,
  },
  scanLine: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 18,
    height: 3.5,
    borderRadius: 2,
  },
  scanOverlayPill: {
    position: 'absolute',
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 2,
    gap: 6,
  },
  scanOverlayText: {
    fontSize: 13,
    fontWeight: '700',
  },
  aiDoneBadge: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    borderWidth: 2,
    gap: 5,
  },
  aiDoneText: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  multiBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  multiTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  multiItem: {
    fontSize: 12,
    lineHeight: 18,
  },
  splitBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  errorBanner: {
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
  cameraBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  halfBtn: {
    flex: 1,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  timeLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  timeInput: {
    fontFamily: fontFamilies.numberBold,
    fontSize: 15,
    borderWidth: 1.8,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    width: 76,
    textAlign: 'center',
  },
  timePeriod: {
    fontSize: 12,
  },
  noteBox: {
    borderWidth: 1.8,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 54,
  },
  noteInput: {
    fontSize: 14,
  },
  bmrHint: {
    fontFamily: fontFamilies.number,
    fontSize: 22,
  },
  presetWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.6,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
  },
  deleteBtn: {
    marginTop: 16,
  },
  confirmTitle: {
    fontFamily: fontFamilies.comic,
    fontSize: 20,
    marginBottom: 6,
  },
  confirmDesc: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
});
