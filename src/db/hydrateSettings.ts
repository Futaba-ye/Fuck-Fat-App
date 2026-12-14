import { db } from './index';
import {
  DEFAULT_AI_SETTINGS,
  DEFAULT_PROFILE,
  useSettingsStore,
  type AiProviderSettings,
  type UserProfile,
} from '@/stores/settingsStore';
import { todayStr } from '@/domain/dates';
import type { MotionIntensity } from '@/motion/springs';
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

  const motionIntensity: MotionIntensity =
    raw.motionIntensity === 'standard' ||
    raw.motionIntensity === 'reduced' ||
    raw.motionIntensity === 'cute'
      ? raw.motionIntensity
      : 'cute';

  const profile: UserProfile = {
    nickname: raw.nickname || DEFAULT_PROFILE.nickname,
    currentWeight: raw.currentWeight ? Number(raw.currentWeight) : DEFAULT_PROFILE.currentWeight,
    targetWeight: raw.targetWeight ? Number(raw.targetWeight) : DEFAULT_PROFILE.targetWeight,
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
    motionIntensity,
    defaultBmr: currentBmr,
    profile,
    ai,
  });
}

export async function saveProfilePatch(patch: Partial<UserProfile>): Promise<void> {
  useSettingsStore.getState().updateProfile(patch);
  const record: Record<string, string> = {};
  if (patch.nickname !== undefined) record.nickname = patch.nickname;
  if (patch.currentWeight !== undefined) record.currentWeight = String(patch.currentWeight);
  if (patch.targetWeight !== undefined) record.targetWeight = String(patch.targetWeight);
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

export async function saveMotionIntensity(intensity: MotionIntensity): Promise<void> {
  useSettingsStore.getState().setMotionIntensity(intensity);
  await db.setSetting('motionIntensity', intensity);
}

export async function saveThemeName(theme: ThemeName): Promise<void> {
  useSettingsStore.getState().setThemeName(theme);
  await db.setSetting('themeName', theme);
}
