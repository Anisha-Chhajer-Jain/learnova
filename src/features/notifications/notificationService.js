import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { isRunningInExpoGo } from "expo";

const CHANNEL_ID = "study-reminders";
const REMINDERS_KEY = "campusmate_local_reminders";
const SESSION_REMINDERS_KEY = "uniflow_session_reminders";

let notificationsModule;

function getNotifications() {
  if (Platform.OS === "web" || isRunningInExpoGo()) return null;
  if (!notificationsModule) {
    notificationsModule = require("expo-notifications");
  }
  return notificationsModule;
}

const initialNotifications = getNotifications();
if (initialNotifications) {
  initialNotifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function requestNotificationPermission() {
  const Notifications = getNotifications();
  if (!Notifications) {
    throw new Error(
      Platform.OS === "web"
        ? "Study reminders are available in the Android and iOS app."
        : "Study reminders require a development build and are unavailable in Expo Go.",
    );
  }

  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Study reminders",
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#6d5ce8",
  });

  if (Notifications.getPermissionsAsync) {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return current;
    if (!current.canAskAgain) return current;
  }
  return Notifications.requestPermissionsAsync();
}

export async function scheduleStudyReminder({ title, body, date, screen }) {
  const Notifications = getNotifications();
  if (!Notifications) {
    throw new Error(
      Platform.OS === "web"
        ? "Study reminders are available in the Android and iOS app."
        : "Study reminders require a development build and are unavailable in Expo Go.",
    );
  }
  if (!title.trim() || !body.trim()) {
    throw new Error("Add a title and message for the reminder.");
  }
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    throw new Error("Choose a reminder time in the future.");
  }

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: { screen },
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: CHANNEL_ID,
    },
  });

  try {
    const reminders = await getSavedReminders();
    await saveReminders([{ identifier, title, body, date: date.toISOString() }, ...reminders]);
  } catch (error) {
    await Notifications.cancelScheduledNotificationAsync(identifier);
    throw error;
  }
  return identifier;
}

export async function getSavedReminders() {
  const value = await AsyncStorage.getItem(REMINDERS_KEY);
  if (!value) return [];
  const reminders = JSON.parse(value);
  if (!Array.isArray(reminders)) {
    throw new Error("Saved reminder list has an invalid format.");
  }
  return reminders.filter((reminder) => new Date(reminder.date).getTime() > Date.now());
}

export async function cancelStudyReminder(identifier) {
  const Notifications = getNotifications();
  if (Notifications) {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  const reminders = await getSavedReminders();
  await saveReminders(reminders.filter((reminder) => reminder.identifier !== identifier));
}

export async function cancelAllStudyReminders() {
  const Notifications = getNotifications();
  const reminders = await getSavedReminders();
  const sessionReminders = await getSessionReminders();
  if (Notifications) {
    await Promise.all(reminders.map(({ identifier }) =>
      Notifications.cancelScheduledNotificationAsync(identifier)
    ));
    await Promise.all(sessionReminders.map(({ identifier }) =>
      Notifications.cancelScheduledNotificationAsync(identifier)
    ));
  }
  await saveReminders([]);
  await AsyncStorage.setItem(SESSION_REMINDERS_KEY, JSON.stringify([]));
}

export async function scheduleSessionReminder(session) {
  await cancelSessionReminder(session._id);
  if (!session.reminderMinutes) return null;

  const Notifications = getNotifications();
  const permission = await requestNotificationPermission();
  if (!permission.granted) {
    throw new Error("Allow notifications in device settings to set a study reminder.");
  }

  const [year, month, day] = session.date.split("-").map(Number);
  const [hours, minutes] = session.startTime.split(":").map(Number);
  const reminderAt = new Date(year, month - 1, day, hours, minutes);
  reminderAt.setMinutes(reminderAt.getMinutes() - session.reminderMinutes);
  if (reminderAt.getTime() <= Date.now()) {
    throw new Error("The selected reminder time has already passed.");
  }

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: `Study session: ${session.subject}`,
      body: `${session.title} starts in ${session.reminderMinutes} minutes.`,
      data: { screen: "Planner", sessionId: session._id },
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: reminderAt,
      channelId: CHANNEL_ID,
    },
  });

  try {
    const saved = await getSessionReminders();
    await AsyncStorage.setItem(SESSION_REMINDERS_KEY, JSON.stringify([
      ...saved.filter((reminder) => reminder.sessionId !== session._id),
      { sessionId: session._id, identifier },
    ]));
  } catch (error) {
    await Notifications.cancelScheduledNotificationAsync(identifier);
    throw error;
  }
  return identifier;
}

export async function cancelSessionReminder(sessionId) {
  const Notifications = getNotifications();
  if (!Notifications) return;
  const reminders = await getSessionReminders();
  const reminder = reminders.find((item) => item.sessionId === sessionId);
  if (reminder) {
    await Notifications.cancelScheduledNotificationAsync(reminder.identifier);
    await AsyncStorage.setItem(
      SESSION_REMINDERS_KEY,
      JSON.stringify(reminders.filter((item) => item.sessionId !== sessionId)),
    );
  }
}

export async function remapSessionReminder(previousId, nextId) {
  if (Platform.OS === "web" || isRunningInExpoGo()) return;
  const reminders = await getSessionReminders();
  const reminder = reminders.find((item) => item.sessionId === previousId);
  if (!reminder) return;
  await AsyncStorage.setItem(SESSION_REMINDERS_KEY, JSON.stringify(
    reminders.map((item) => item.sessionId === previousId
      ? { ...item, sessionId: nextId }
      : item),
  ));
}

async function getSessionReminders() {
  const saved = await AsyncStorage.getItem(SESSION_REMINDERS_KEY);
  if (!saved) return [];
  const reminders = JSON.parse(saved);
  if (!Array.isArray(reminders)) {
    throw new Error("Saved session reminders have an invalid format.");
  }
  return reminders;
}

async function saveReminders(reminders) {
  await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders));
}
