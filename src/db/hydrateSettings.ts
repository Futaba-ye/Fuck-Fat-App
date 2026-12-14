import { db } from './index';
import {
  DEFAULT_AI_SETTINGS,
  DEFAULT_PROFILE,
  useSettingsStore,
  type AiProviderSettings,
  type Gender,
  type UserProfile,
} from '@/stores/settingsStore';
import { todayStr } from '@/domain/dates';
import type { ThemeName } from '@/theme/tokens';

export async function hydrateAppSettings(): Promise<void> {
  await db.init();
  const [raw, currentBmr] = await Promise.all([
    db.getAllSettings(),
    db.getBmrForDate(todayStr()),
  ]);

  const themeName: ThemeName =
    raw.themeName === 'yellow' || raw.themeName === 'green' || raw.themeName === 'pink'
      ? raw.themeName
      : 'pink';

  // Support both new animationsEnabled ('true'/'false') and legacy motionIntensity
  let animationsEnabled = true;
  if (raw.animationsEnabled === 'false') {
    animationsEnabled = false;
  } else if (raw.animationsEnabled === 'true') {
    animationsEnabled = true;
  } else if (raw.motionIntensity === 'reduced') {
    animationsEnabled = false;
  }

  const gender: Gender = raw.gender === 'male' ? 'male' : 'female';

  const profile: UserProfile = {
    nickname: raw.nickname || DEFAULT_PROFILE.nickname,
    gender,
    age: raw.age ? Number(raw.age) : DEFAULT_PROFILE.age,
    heightCm: raw.heightCm ? Number(raw.heightCm) : DEFAULT_PROFILE.heightCm,
    currentWeight: raw.currentWeight ? Number(raw.currentWeight) : DEFAULT_PROFILE.currentWeight,
    targetWeight: raw.targetWeight ? Number(raw.targetWeight) : DEFAULT_PROFILE.targetWeight,
    bodyFatPct:
      raw.bodyFatPct && raw.bodyFatPct !== '' ? Number(raw.bodyFatPct) : null,
    dailyTarget: raw.dailyTarget ? Number(raw.dailyTarget) : DEFAULT_PROFILE.dailyTarget,
    reminderEnabled: raw.reminderEnabled === 'true',
    reminderHour: raw.reminderHour ? Number(raw.reminderHour) : DEFAULT_PROFILE.reminderHour,
    reminderMinute: raw.reminderMinute ? Number(raw.reminderMinute) : DEFAULT_PROFILE.reminderMinute,
  };

  const ai: AiProviderSettings = {
    providerId: raw.aiProviderId || DEFAULT_AI_SETTINGS.providerId,
    baseURL: raw.aiBaseURL || DEFAULT_AI_SETTINGS.baseURL,
    visionModel: raw.aiVisionModel || DEFAULT_AI_SETTINGS.visionModel,
    textModel: raw.aiTextModel || DEFAULT_AI_SETTINGS.textModel,
  };

  useSettingsStore.getState().hydrate({
    themeName,
    animationsEnabled,
    defaultBmr: currentBmr,
    profile,
    ai,
  });
}

export async function saveProfilePatch(patch: Partial<UserProfile>): Promise<void> {
  useSettingsStore.getState().updateProfile(patch);
  const record: Record<string, string> = {};
  if (patch.nickname !== undefined) record.nickname = patch.nickname;
  if (patch.gender !== undefined) record.gender = patch.gender;
  if (patch.age !== undefined) record.age = String(patch.age);
  if (patch.heightCm !== undefined) record.heightCm = String(patch.heightCm);
  if (patch.currentWeight !== undefined) record.currentWeight = String(patch.currentWeight);
  if (patch.targetWeight !== undefined) record.targetWeight = String(patch.targetWeight);
  if (patch.bodyFatPct !== undefined) {
    record.bodyFatPct = patch.bodyFatPct === null ? '' : String(patch.bodyFatPct);
  }
  if (patch.dailyTarget !== undefined) record.dailyTarget = String(patch.dailyTarget);
  if (patch.reminderEnabled !== undefined) record.reminderEnabled = String(patch.reminderEnabled);
  if (patch.reminderHour !== undefined) record.reminderHour = String(patch.reminderHour);
  if (patch.reminderMinute !== undefined) record.reminderMinute = String(patch.reminderMinute);
  if (Object.keys(record).length > 0) {
    await db.setSettingsBatch(record);
  }
}

export async function saveAiSettingsPatch(patch: Partial<AiProviderSettings>): Promise<void> {
  useSettingsStore.getState().updateAi(patch);
  const record: Record<string, string> = {};
  if (patch.providerId !== undefined) record.aiProviderId = patch.providerId;
  if (patch.baseURL !== undefined) record.aiBaseURL = patch.baseURL;
  if (patch.visionModel !== undefined) record.aiVisionModel = patch.visionModel;
  if (patch.textModel !== undefined) record.aiTextModel = patch.textModel;
  if (Object.keys(record).length > 0) {
    await db.setSettingsBatch(record);
  }
}

export async function saveAnimationsEnabled(enabled: boolean): Promise<void> {
  useSettingsStore.getState().setAnimationsEnabled(enabled);
  await db.setSetting('animationsEnabled', String(enabled));
}

export async function saveThemeName(theme: ThemeName): Promise<void> {
  useSettingsStore.getState().setThemeName(theme);
  await db.setSetting('themeName', theme);
}
