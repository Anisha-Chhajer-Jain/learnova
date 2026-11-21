import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

const CHANNEL_ID = "study-reminders";
const REMINDERS_KEY = "campusmate_local_reminders";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermission() {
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
  await Notifications.cancelScheduledNotificationAsync(identifier);
  const reminders = await getSavedReminders();
  await saveReminders(reminders.filter((reminder) => reminder.identifier !== identifier));
}

export async function cancelAllStudyReminders() {
  const reminders = await getSavedReminders();
  await Promise.all(reminders.map(({ identifier }) =>
    Notifications.cancelScheduledNotificationAsync(identifier)
  ));
  await saveReminders([]);
}

async function saveReminders(reminders) {
  await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders));
}
