import { create } from 'zustand';
import type { ThemeName } from '@/theme/tokens';

export interface AiProviderSettings {
  providerId: string;
  baseURL: string;
  visionModel: string;
  textModel: string;
}

export type Gender = 'female' | 'male';

export interface UserProfile {
  nickname: string;
  gender: Gender;
  age: number;
  heightCm: number;
  currentWeight: number;
  targetWeight: number;
  bodyFatPct: number | null;
  dailyTarget: number; // e.g. -400 kcal
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
}

export interface InAppReminderPayload {
  title: string;
  body: string;
  id: number;
}

interface SettingsState {
  hydrated: boolean;
  themeName: ThemeName;
  animationsEnabled: boolean;
  defaultBmr: number;
  profile: UserProfile;
  ai: AiProviderSettings;
  dataVersion: number;
  lastCelebratedDate: string | null;
  activeReminderBanner: InAppReminderPayload | null;

  hydrate: (partial: Partial<SettingsState>) => void;
  setThemeName: (theme: ThemeName) => void;
  setAnimationsEnabled: (enabled: boolean) => void;
  setDefaultBmr: (bmr: number) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateAi: (patch: Partial<AiProviderSettings>) => void;
  bumpDataVersion: () => void;
  markCelebratedDate: (date: string) => void;
  showReminderBanner: (title: string, body: string) => void;
  dismissReminderBanner: () => void;
}

export const DEFAULT_AI_SETTINGS: AiProviderSettings = {
  providerId: 'gemini',
  baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
  visionModel: 'gemini-2.5-flash',
  textModel: 'gemini-2.5-flash',
};

export const DEFAULT_PROFILE: UserProfile = {
  nickname: '小猪猪减脂中',
  gender: 'female',
  age: 24,
  heightCm: 165,
  currentWeight: 64.5,
  targetWeight: 58.0,
  bodyFatPct: null,
  dailyTarget: -400,
  reminderEnabled: false,
  reminderHour: 21,
  reminderMinute: 0,
};

export const useSettingsStore = create<SettingsState>((set) => ({
  hydrated: false,
  themeName: 'pink',
  animationsEnabled: true,
  defaultBmr: 1450,
  profile: DEFAULT_PROFILE,
  ai: DEFAULT_AI_SETTINGS,
  dataVersion: 0,
  lastCelebratedDate: null,
  activeReminderBanner: null,

  hydrate: (partial) => set((state) => ({ ...state, ...partial, hydrated: true })),
  setThemeName: (themeName) => set({ themeName }),
  setAnimationsEnabled: (animationsEnabled) => set({ animationsEnabled }),
  setDefaultBmr: (defaultBmr) => set({ defaultBmr }),
  updateProfile: (patch) =>
    set((state) => ({ profile: { ...state.profile, ...patch } })),
  updateAi: (patch) => set((state) => ({ ai: { ...state.ai, ...patch } })),
  bumpDataVersion: () => set((state) => ({ dataVersion: state.dataVersion + 1 })),
  markCelebratedDate: (lastCelebratedDate) => set({ lastCelebratedDate }),
  showReminderBanner: (title, body) =>
    set({ activeReminderBanner: { title, body, id: Date.now() } }),
  dismissReminderBanner: () => set({ activeReminderBanner: null }),
}));
