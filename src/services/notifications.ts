import { Platform } from 'react-native';
import {
  AndroidImportance,
  cancelAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';

const REMINDER_CHANNEL_ID = 'daily-calorie-reminder';

export async function configureNotificationBehavior(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    if (Platform.OS === 'android') {
      await setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
        name: '每日热量记录提醒',
        importance: AndroidImportance.DEFAULT,
        lightColor: '#FF96AC',
      });
    }
  } catch {
    // ignore in restricted environments
  }
}

export async function syncDailyReminder(
  enabled: boolean,
  hour: number,
  minute: number
): Promise<{ ok: boolean; message?: string }> {
  if (Platform.OS === 'web') {
    return {
      ok: true,
      message: enabled
        ? `已保存每日 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} 提醒（本地推送将在手机端生效）`
        : '已关闭每日提醒',
    };
  }

  await cancelAllScheduledNotificationsAsync();
  if (!enabled) {
    return { ok: true, message: '已关闭每日记录提醒' };
  }

  const existing = await getPermissionsAsync();
  let status = existing.status;
  if (status !== 'granted') {
    const requested = await requestPermissionsAsync();
    status = requested.status;
  }

  if (status !== 'granted') {
    return { ok: false, message: '未获得系统通知权限，请在系统设置中允许通知' };
  }

  await scheduleNotificationAsync({
    content: {
      title: '🐷 小猪提醒：今天的热量差记了吗？',
      body: '花 10 秒补全今天的餐食和活动消耗，离目标又近一步～',
      sound: true,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
    },
  });

  return {
    ok: true,
    message: `已开启每日 ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} 提醒`,
  };
}
