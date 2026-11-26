import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getNotificationsModule } from "./notificationsClient";

const ACTIVE_NOTIFICATION_KEY = "learnova_focus_notification_id";
const DAILY_REMINDER_KEY = "learnova_focus_daily_reminder_id";
const FOCUS_CHANNEL_ID = "focus-sessions";
const REMINDER_CHANNEL_ID = "study-reminders";

let handlerConfigured = false;

export function configureFocusNotifications() {
  const Notifications = getNotificationsModule();
  if (handlerConfigured || !Notifications) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureFocusNotificationChannels() {
  const Notifications = getNotificationsModule();
  if (Platform.OS !== "android" || !Notifications) return;
  try {
    await Notifications.setNotificationChannelAsync(FOCUS_CHANNEL_ID, {
      name: "Deep Focus Sessions",
      importance: Notifications.AndroidImportance.HIGH,
      sound: "default",
      vibrationPattern: [0, 250, 200, 250],
      lightColor: "#8b7bff",
    });
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: "Daily Focus Reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: "default",
    });
  } catch {
    // Ignore channel errors on unsupported environments
  }
}

export async function requestFocusNotificationPermission() {
  const Notifications = getNotificationsModule();
  if (!Notifications) return false;
  try {
    configureFocusNotifications();
    await ensureFocusNotificationChannels();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted || current.status === "granted") {
      return true;
    }
    const requested = await Notifications.requestPermissionsAsync();
    return Boolean(requested.granted || requested.status === "granted");
  } catch {
    return false;
  }
}

export async function cancelFocusNotification() {
  const Notifications = getNotificationsModule();
  if (!Notifications) return;
  try {
    const existingId = await AsyncStorage.getItem(ACTIVE_NOTIFICATION_KEY);
    if (existingId) {
      await Notifications.cancelScheduledNotificationAsync(existingId);
      await AsyncStorage.removeItem(ACTIVE_NOTIFICATION_KEY);
    }
  } catch {
    // Ignore cancellation errors
  }
}

export async function scheduleFocusCompletionNotification({
  secondsFromNow,
  subject,
  task,
  isBreak = false,
}) {
  const Notifications = getNotificationsModule();
  if (!Notifications) return null;
  const safeSeconds = Math.max(1, Math.round(secondsFromNow));

  try {
    const granted = await requestFocusNotificationPermission();
    if (!granted) return null;

    // Cancel any previous focus/break notification so duplicates never accumulate
    await cancelFocusNotification();

    const title = isBreak
      ? "Break complete!"
      : `Focus session complete${subject ? `: ${subject}` : ""}`;
    const body = isBreak
      ? "Ready to jump back into your next focus session?"
      : task
        ? `Great work finishing "${task}".`
        : "Awesome focus! Take a short break or log another session.";

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: "default",
        data: { route: "/focus-session", type: isBreak ? "break_complete" : "focus_complete" },
        ...(Platform.OS === "android" ? { channelId: FOCUS_CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: safeSeconds,
      },
    });

    await AsyncStorage.setItem(ACTIVE_NOTIFICATION_KEY, identifier);
    return identifier;
  } catch {
    return null;
  }
}

export async function scheduleDailyFocusReminder(hour = 19, minute = 0) {
  const Notifications = getNotificationsModule();
  if (!Notifications) return false;
  try {
    const granted = await requestFocusNotificationPermission();
    if (!granted) return false;

    await cancelDailyFocusReminder();

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Time for Deep Focus",
        body: "Set a 25-minute distraction-free goal in Learnova.",
        sound: "default",
        data: { route: "/focus", type: "daily_reminder" },
        ...(Platform.OS === "android" ? { channelId: REMINDER_CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });

    await AsyncStorage.setItem(DAILY_REMINDER_KEY, identifier);
    return true;
  } catch {
    return false;
  }
}

export async function cancelDailyFocusReminder() {
  const Notifications = getNotificationsModule();
  if (!Notifications) return;
  try {
    const existingId = await AsyncStorage.getItem(DAILY_REMINDER_KEY);
    if (existingId) {
      await Notifications.cancelScheduledNotificationAsync(existingId);
      await AsyncStorage.removeItem(DAILY_REMINDER_KEY);
    }
  } catch {
    // Ignore errors
  }
}

export async function isDailyFocusReminderEnabled() {
  try {
    const existingId = await AsyncStorage.getItem(DAILY_REMINDER_KEY);
    return Boolean(existingId);
  } catch {
    return false;
  }
}
