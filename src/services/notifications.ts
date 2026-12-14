import { Linking, Platform } from 'react-native';
import {
  addNotificationReceivedListener,
  AndroidImportance,
  cancelAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';

const REMINDER_CHANNEL_ID = 'daily-calorie-reminder-v2';

export type ReminderPermissionState = 'granted' | 'denied' | 'undetermined' | 'web';

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: '每日热量记录提醒',
      description: '在自定义时间提醒记录今日餐食与热量差',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 180, 100, 180],
      lightColor: '#FF96AC',
      enableVibrate: true,
    });
  } catch {
    // ignore on unsupported environments
  }
}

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
    await ensureAndroidChannel();
  } catch {
    // ignore in restricted environments
  }
}

export async function getReminderPermissionStatus(): Promise<ReminderPermissionState> {
  if (Platform.OS === 'web') return 'web';
  try {
    const res = await getPermissionsAsync();
    if (res.status === 'granted') return 'granted';
    if (res.status === 'denied') return 'denied';
    return 'undetermined';
  } catch {
    return 'undetermined';
  }
}

export async function openSystemNotificationSettings(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Linking.openSettings();
  } catch {
    // ignore
  }
}

export function subscribeForegroundReminder(
  onReceive: (title: string, body: string) => void
): () => void {
  if (Platform.OS === 'web') return () => {};
  try {
    const sub = addNotificationReceivedListener((notification) => {
      const content = notification.request.content;
      onReceive(
        content.title ?? '🐷 小猪提醒：今天的热量差记了吗？',
        content.body ?? '花 10 秒补全今天的餐食和活动消耗吧～'
      );
    });
    return () => sub.remove();
  } catch {
    return () => {};
  }
}

export function formatReminderTime(hour: number, minute: number): string {
  const hh = String(Math.max(0, Math.min(23, Math.round(hour)))).padStart(2, '0');
  const mm = String(Math.max(0, Math.min(59, Math.round(minute)))).padStart(2, '0');
  return `${hh}:${mm}`;
}

export async function syncDailyReminder(
  enabled: boolean,
  hour: number,
  minute: number
): Promise<{
  ok: boolean;
  permissionDenied?: boolean;
  message: string;
}> {
  const safeHour = Math.max(0, Math.min(23, Math.round(hour)));
  const safeMinute = Math.max(0, Math.min(59, Math.round(minute)));
  const timeText = formatReminderTime(safeHour, safeMinute);

  if (Platform.OS === 'web') {
    return {
      ok: true,
      message: enabled
        ? `已保存每日 ${timeText} 提醒（手机端将自动触发系统本地通知，应用内也将弹出可爱动画通知框）`
        : '已关闭每日记录提醒',
    };
  }

  try {
    await ensureAndroidChannel();
    await cancelAllScheduledNotificationsAsync();

    if (!enabled) {
      return { ok: true, message: '已关闭每日记录提醒' };
    }

    const existing = await getPermissionsAsync();
    let status = existing.status;
    if (status !== 'granted') {
      const requested = await requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: false, allowSound: true },
      });
      status = requested.status;
    }

    if (status !== 'granted') {
      return {
        ok: false,
        permissionDenied: true,
        message: '未获得手机通知权限，请点击「前往系统设置」开启通知权限后再试',
      };
    }

    await scheduleNotificationAsync({
      content: {
        title: '🐷 小猪提醒：今天的热量差记了吗？',
        body: '花 10 秒补全今天的餐食和活动消耗，离目标又近一步～',
        sound: true,
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour: safeHour,
        minute: safeMinute,
        channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
      },
    });

    return {
      ok: true,
      message: `已开启每日 ${timeText} 本地提醒！应用前台收到时还将弹出小猪动画通知框～`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? `设置提醒失败：${err.message}` : '设置提醒失败，请稍后重试',
    };
  }
}
