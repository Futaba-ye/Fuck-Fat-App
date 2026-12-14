import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { ZCOOLKuaiLe_400Regular } from '@expo-google-fonts/zcool-kuaile';
import { Baloo2_700Bold, Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppThemeProvider } from '@/theme/ThemeProvider';
import { ReminderBanner } from '@/components/ReminderBanner';
import { useSettingsStore } from '@/stores/settingsStore';
import { hydrateAppSettings } from '@/db/hydrateSettings';
import { db } from '@/db';
import { todayStr } from '@/domain/dates';
import {
  configureNotificationBehavior,
  subscribeForegroundReminder,
} from '@/services/notifications';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const themeName = useSettingsStore((s) => s.themeName);
  const animationsEnabled = useSettingsStore((s) => s.animationsEnabled);
  const showReminderBanner = useSettingsStore((s) => s.showReminderBanner);
  const [dbReady, setDbReady] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    ZCOOLKuaiLe_400Regular,
    Baloo2_700Bold,
    Baloo2_800ExtraBold,
  });

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeForegroundReminder((title, body) => {
      showReminderBanner(title, body);
    });

    (async () => {
      try {
        await hydrateAppSettings();
        await configureNotificationBehavior();

        // If user enabled daily reminder and opened the app past their reminder time without logging today, pop animated banner once
        const { profile } = useSettingsStore.getState();
        if (profile.reminderEnabled) {
          const now = new Date();
          const nowMin = now.getHours() * 60 + now.getMinutes();
          const targetMin = profile.reminderHour * 60 + profile.reminderMinute;
          if (nowMin >= targetMin) {
            const todayEntries = await db.getFoodEntriesByDate(todayStr(now));
            if (todayEntries.length === 0 && active) {
              setTimeout(() => {
                useSettingsStore
                  .getState()
                  .showReminderBanner(
                    '🐷 小猪提醒：今天的热量差记了吗？',
                    '已经到你设定的提醒时间啦，快来补记今天的第一餐吧～'
                  );
              }, 700);
            }
          }
        }
      } catch (err) {
        console.warn('Init error:', err);
      } finally {
        if (active) setDbReady(true);
      }
    })();

    return () => {
      active = false;
      unsubscribe();
    };
  }, [showReminderBanner]);

  const ready = dbReady && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (ready) {
      void SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppThemeProvider themeName={themeName}>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              gestureEnabled: true,
              animation: animationsEnabled ? 'slide_from_right' : 'none',
            }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="day/[date]" options={{ headerShown: false }} />
            <Stack.Screen
              name="entry/new"
              options={{
                presentation: 'modal',
                animation: animationsEnabled ? 'slide_from_bottom' : 'none',
                headerShown: false,
              }}
            />
            <Stack.Screen
              name="entry/[id]"
              options={{
                presentation: 'modal',
                animation: animationsEnabled ? 'slide_from_bottom' : 'none',
                headerShown: false,
              }}
            />
            <Stack.Screen name="settings/bmr" options={{ headerShown: false }} />
            <Stack.Screen name="settings/ai" options={{ headerShown: false }} />
            <Stack.Screen name="settings/data" options={{ headerShown: false }} />
          </Stack>
          <ReminderBanner />
        </AppThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
