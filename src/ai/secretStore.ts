import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const API_KEY_STORAGE = 'calorie_note_ai_api_key';

export async function getAiApiKey(): Promise<string> {
  if (Platform.OS === 'web') {
    try {
      return typeof localStorage !== 'undefined'
        ? (localStorage.getItem(API_KEY_STORAGE) ?? '')
        : '';
    } catch {
      return '';
    }
  }
  try {
    return (await SecureStore.getItemAsync(API_KEY_STORAGE)) ?? '';
  } catch {
    return '';
  }
}

export async function setAiApiKey(apiKey: string): Promise<void> {
  const trimmed = apiKey.trim();
  if (Platform.OS === 'web') {
    try {
      if (typeof localStorage !== 'undefined') {
        if (trimmed) localStorage.setItem(API_KEY_STORAGE, trimmed);
        else localStorage.removeItem(API_KEY_STORAGE);
      }
    } catch {
      // ignore
    }
    return;
  }
  if (trimmed) {
    await SecureStore.setItemAsync(API_KEY_STORAGE, trimmed);
  } else {
    await SecureStore.deleteItemAsync(API_KEY_STORAGE);
  }
}
