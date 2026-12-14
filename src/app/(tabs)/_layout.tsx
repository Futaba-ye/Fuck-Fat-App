import React from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { CustomTabBar } from '@/components/CustomTabBar';
import { useSettingsStore } from '@/stores/settingsStore';

export default function TabsLayout() {
  const animationsEnabled = useSettingsStore((s) => s.animationsEnabled);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: animationsEnabled ? 'shift' : 'none',
      }}
      tabBar={(props) => <CustomTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: '日历' }} />
      <Tabs.Screen name="record" options={{ title: '记录' }} />
      <Tabs.Screen name="report" options={{ title: '报告' }} />
      <Tabs.Screen name="profile" options={{ title: '我的' }} />
    </Tabs>
  );
}
