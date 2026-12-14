import { create } from 'zustand';
import type { ThemeName } from '@/theme/tokens';
import type { MotionIntensity } from '@/motion/springs';

export interface AiProviderSettings {
  providerId: string;
  baseURL: string;
  visionModel: string;
  textModel: string;
}

export interface UserProfile {
  nickname: string;
  currentWeight: number;
  targetWeight: number;
  dailyTarget: number; // e.g. -400 kcal
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
}

interface SettingsState {
  hydrated: boolean;
  themeName: ThemeName;
  motionIntensity: MotionIntensity;
  defaultBmr: number;
  profile: UserProfile;
  ai: AiProviderSettings;
  dataVersion: number;
  lastCelebratedDate: string | null;

  hydrate: (partial: Partial<SettingsState>) => void;
  setThemeName: (theme: ThemeName) => void;
  setMotionIntensity: (intensity: MotionIntensity) => void;
  setDefaultBmr: (bmr: number) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateAi: (patch: Partial<AiProviderSettings>) => void;
  bumpDataVersion: () => void;
  markCelebratedDate: (date: string) => void;
}

export const DEFAULT_AI_SETTINGS: AiProviderSettings = {
  providerId: 'gemini',
  baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
  visionModel: 'gemini-2.5-flash',
  textModel: 'gemini-2.5-flash',
};

export const DEFAULT_PROFILE: UserProfile = {
  nickname: '小猪猪减脂中',
  currentWeight: 64.5,
  targetWeight: 58.0,
  dailyTarget: -400,
  reminderEnabled: false,
  reminderHour: 21,
  reminderMinute: 0,
};

export const useSettingsStore = create<SettingsState>((set) => ({
  hydrated: false,
  themeName: 'pink',
  motionIntensity: 'cute',
  defaultBmr: 1450,
  profile: DEFAULT_PROFILE,
  ai: DEFAULT_AI_SETTINGS,
  dataVersion: 0,
  lastCelebratedDate: null,

  hydrate: (partial) => set((state) => ({ ...state, ...partial, hydrated: true })),
  setThemeName: (themeName) => set({ themeName }),
  setMotionIntensity: (motionIntensity) => set({ motionIntensity }),
  setDefaultBmr: (defaultBmr) => set({ defaultBmr }),
  updateProfile: (patch) =>
    set((state) => ({ profile: { ...state.profile, ...patch } })),
  updateAi: (patch) => set((state) => ({ ai: { ...state.ai, ...patch } })),
  bumpDataVersion: () => set((state) => ({ dataVersion: state.dataVersion + 1 })),
  markCelebratedDate: (lastCelebratedDate) => set({ lastCelebratedDate }),
}));
