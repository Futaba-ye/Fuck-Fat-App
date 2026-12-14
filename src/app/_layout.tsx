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
import { useSettingsStore } from '@/stores/settingsStore';
import { hydrateAppSettings } from '@/db/hydrateSettings';
import { configureNotificationBehavior } from '@/services/notifications';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const themeName = useSettingsStore((s) => s.themeName);
  const [dbReady, setDbReady] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    ZCOOLKuaiLe_400Regular,
    Baloo2_700Bold,
    Baloo2_800ExtraBold,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await hydrateAppSettings();
        await configureNotificationBehavior();
      } catch (err) {
        console.warn('Init error:', err);
      } finally {
        if (active) setDbReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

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
              animation: 'slide_from_right',
            }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="day/[date]" options={{ headerShown: false }} />
            <Stack.Screen
              name="entry/new"
              options={{
                presentation: 'modal',
                animation: 'slide_from_bottom',
                headerShown: false,
              }}
            />
            <Stack.Screen
              name="entry/[id]"
              options={{
                presentation: 'modal',
                animation: 'slide_from_bottom',
                headerShown: false,
              }}
            />
            <Stack.Screen name="settings/bmr" options={{ headerShown: false }} />
            <Stack.Screen name="settings/ai" options={{ headerShown: false }} />
            <Stack.Screen name="settings/data" options={{ headerShown: false }} />
          </Stack>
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
