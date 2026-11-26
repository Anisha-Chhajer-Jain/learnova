import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getNotificationsModule } from "./notificationsClient";

const SCHEDULED_MAP_KEY = "learnova_study_scheduled_notifications";
const OVERDUE_LOG_KEY = "learnova_overdue_notified_log";

const ASSIGNMENT_CHANNEL = "assignments";
const EXAM_CHANNEL = "exams";
const OVERDUE_CHANNEL = "overdue";

export const DEFAULT_NOTIFICATION_PREFS = {
  assignmentReminders: true,
  examReminders: true,
  overdueNotifications: true,
  examPrepReminders: true,
  soundEnabled: true,
  vibrationEnabled: true,
  assignmentTimings: ["24h", "3h", "30m"],
  examTimings: ["7d", "3d", "1d", "1h"],
  preferredTime: "09:00",
};

const ASSIGNMENT_OFFSETS_MS = {
  "24h": 24 * 60 * 60 * 1000,
  "3h": 3 * 60 * 60 * 1000,
  "30m": 30 * 60 * 1000,
};

const EXAM_OFFSETS_MS = {
  "7d": 7 * 24 * 60 * 60 * 1000,
  "3d": 3 * 24 * 60 * 60 * 1000,
  "1d": 24 * 60 * 60 * 1000,
  "1h": 60 * 60 * 1000,
};

export async function ensureStudyNotificationChannels(prefs = DEFAULT_NOTIFICATION_PREFS) {
  const Notifications = getNotificationsModule();
  if (Platform.OS !== "android" || !Notifications) return;
  const sound = prefs.soundEnabled !== false ? "default" : null;
  const vibrationPattern = prefs.vibrationEnabled !== false ? [0, 250, 150, 250] : undefined;

  try {
    await Notifications.setNotificationChannelAsync(ASSIGNMENT_CHANNEL, {
      name: "Assignment Deadlines",
      importance: Notifications.AndroidImportance.HIGH,
      sound,
      vibrationPattern,
    });
    await Notifications.setNotificationChannelAsync(EXAM_CHANNEL, {
      name: "Exam Schedule & Prep",
      importance: Notifications.AndroidImportance.HIGH,
      sound,
      vibrationPattern,
    });
    await Notifications.setNotificationChannelAsync(OVERDUE_CHANNEL, {
      name: "Overdue Assignments",
      importance: Notifications.AndroidImportance.HIGH,
      sound,
      vibrationPattern,
    });
  } catch {
    // Ignore channel errors on unsupported environments
  }
}

export async function requestStudyNotificationPermission(prefs) {
  const Notifications = getNotificationsModule();
  if (!Notifications) return false;
  try {
    await ensureStudyNotificationChannels(prefs);
    const current = await Notifications.getPermissionsAsync();
    if (current.granted || current.status === "granted") return true;
    const requested = await Notifications.requestPermissionsAsync();
    return Boolean(requested.granted || requested.status === "granted");
  } catch {
    return false;
  }
}

// Parse local YYYY-MM-DD and HH:mm into a local Date object
export function parseLocalDateTime(dateStr, timeStr = "23:59") {
  if (!dateStr) return null;
  const cleanDate = String(dateStr).slice(0, 10);
  const [year, month, day] = cleanDate.split("-").map(Number);
  if (!year || !month || !day) return null;

  const timeMatch = String(timeStr || "23:59").match(/^(\d{1,2}):(\d{2})$/);
  const hours = timeMatch ? Math.min(23, Number(timeMatch[1])) : 23;
  const minutes = timeMatch ? Math.min(59, Number(timeMatch[2])) : 59;

  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

async function loadScheduledMap() {
  try {
    const raw = await AsyncStorage.getItem(SCHEDULED_MAP_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function saveScheduledMap(map) {
  try {
    await AsyncStorage.setItem(SCHEDULED_MAP_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export async function cancelScheduledRemindersForItem(itemKey) {
  const Notifications = getNotificationsModule();
  const map = await loadScheduledMap();
  const ids = map[itemKey] || [];
  if (Notifications) {
    for (const id of ids) {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {
        // Already fired or removed
      }
    }
  }
  if (map[itemKey]) {
    delete map[itemKey];
    await saveScheduledMap(map);
  }
}

async function scheduleLocalNotification({ title, body, triggerDate, channelId, data, prefs }) {
  const Notifications = getNotificationsModule();
  if (!Notifications) return null;
  const secondsFromNow = Math.floor((triggerDate.getTime() - Date.now()) / 1000);
  if (secondsFromNow <= 5) return null;

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: prefs.soundEnabled !== false ? "default" : undefined,
        data,
        ...(Platform.OS === "android" ? { channelId } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: secondsFromNow,
      },
    });
    return id;
  } catch {
    return null;
  }
}

export async function fireImmediateLocalNotification({ title, body, channelId, data, prefs }) {
  const Notifications = getNotificationsModule();
  if (!Notifications) return null;
  const granted = await requestStudyNotificationPermission(prefs);
  if (!granted) return null;

  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: prefs.soundEnabled !== false ? "default" : undefined,
        data,
        ...(Platform.OS === "android" ? { channelId } : {}),
      },
      trigger: null,
    });
  } catch {
    return null;
  }
}

// Schedule 24h, 3h, and 30m reminders for an assignment
export async function scheduleAssignmentReminders(task, prefs = DEFAULT_NOTIFICATION_PREFS) {
  if (!task?._id) return [];
  const itemKey = `task_${task._id}`;

  // Always cancel old reminders before rescheduling or when completed
  await cancelScheduledRemindersForItem(itemKey);

  if (!prefs.assignmentReminders || task.status === "completed") {
    return [];
  }

  const deadlineDate = parseLocalDateTime(task.dueDate, task.dueTime || "23:59");
  if (!deadlineDate || deadlineDate.getTime() <= Date.now()) {
    return [];
  }

  const granted = await requestStudyNotificationPermission(prefs);
  const subjectLabel = task.subject && task.subject !== "General" ? `${task.subject} ` : "";
  const timings = Array.isArray(prefs.assignmentTimings) ? prefs.assignmentTimings : ["24h", "3h", "30m"];
  const scheduledIds = [];
  const createdRecords = [];

  const copyByTiming = {
    "24h": {
      title: `Assignment due tomorrow: ${task.title}`,
      body: `Your ${subjectLabel}assignment "${task.title}" is due in 24 hours. Don't forget to complete it!`,
      type: "deadline_24h",
    },
    "3h": {
      title: `3 hours left: ${task.title}`,
      body: `Only 3 hours left to submit your ${subjectLabel}assignment "${task.title}".`,
      type: "deadline_3h",
    },
    "30m": {
      title: `Urgent: ${task.title} due in 30m`,
      body: `Your ${subjectLabel}assignment deadline is approaching. Submit it now!`,
      type: "deadline_30m",
    },
  };

  for (const key of timings) {
    const offset = ASSIGNMENT_OFFSETS_MS[key];
    const copy = copyByTiming[key];
    if (!offset || !copy) continue;

    const triggerDate = new Date(deadlineDate.getTime() - offset);
    if (triggerDate.getTime() <= Date.now()) continue;

    if (granted) {
      const id = await scheduleLocalNotification({
        title: copy.title,
        body: copy.body,
        triggerDate,
        channelId: ASSIGNMENT_CHANNEL,
        data: { route: "/tasks", relatedId: task._id, type: copy.type },
        prefs,
      });
      if (id) scheduledIds.push(id);
    }

    createdRecords.push({
      dedupeKey: `task_${task._id}_${copy.type}_${deadlineDate.toISOString().slice(0, 16)}`,
      title: copy.title,
      description: copy.body,
      category: "assignment",
      type: copy.type,
      relatedId: task._id,
      relatedType: "task",
      scheduledFor: triggerDate.toISOString(),
    });
  }

  if (scheduledIds.length > 0) {
    const map = await loadScheduledMap();
    map[itemKey] = scheduledIds;
    await saveScheduledMap(map);
  }

  return createdRecords;
}

// Schedule 7d, 3d, 1d, 1h reminders + prep reminder for an Exam session
export async function scheduleExamReminders(session, prefs = DEFAULT_NOTIFICATION_PREFS) {
  if (!session?._id) return [];
  const itemKey = `exam_${session._id}`;

  await cancelScheduledRemindersForItem(itemKey);

  const isExam = session.category === "Exam" || session.category === "Exam Prep";
  if (!isExam || !prefs.examReminders || session.status === "completed") {
    return [];
  }

  const examDate = parseLocalDateTime(session.date, session.startTime || "09:00");
  if (!examDate || examDate.getTime() <= Date.now()) {
    return [];
  }

  const granted = await requestStudyNotificationPermission(prefs);
  const locationText = session.location ? ` at ${session.location}` : "";
  const timeText = session.startTime ? ` (${session.startTime})` : "";
  const timings = Array.isArray(prefs.examTimings) ? prefs.examTimings : ["7d", "3d", "1d", "1h"];
  const scheduledIds = [];
  const createdRecords = [];

  const copyByTiming = {
    "7d": {
      title: `${session.subject} exam in 7 days`,
      body: `Your ${session.subject} exam on ${session.date}${timeText}${locationText} is in 7 days. Start your preparation!`,
      type: "exam_7d",
    },
    "3d": {
      title: `${session.subject} exam in 3 days`,
      body: `Only 3 days left for your ${session.subject} examination${locationText}. Revise important topics!`,
      type: "exam_3d",
    },
    "1d": {
      title: `${session.subject} exam tomorrow`,
      body: `Final revision day! Your ${session.subject} exam is tomorrow${timeText}${locationText}.`,
      type: "exam_1d",
    },
    "1h": {
      title: `${session.subject} exam starts in 1 hour`,
      body: `Your ${session.subject} exam starts in 1 hour${locationText}. Good luck!`,
      type: "exam_1h",
    },
  };

  for (const key of timings) {
    const offset = EXAM_OFFSETS_MS[key];
    const copy = copyByTiming[key];
    if (!offset || !copy) continue;

    const triggerDate = new Date(examDate.getTime() - offset);
    if (triggerDate.getTime() <= Date.now()) continue;

    if (granted) {
      const id = await scheduleLocalNotification({
        title: copy.title,
        body: copy.body,
        triggerDate,
        channelId: EXAM_CHANNEL,
        data: { route: "/planner", relatedId: session._id, type: copy.type },
        prefs,
      });
      if (id) scheduledIds.push(id);
    }

    createdRecords.push({
      dedupeKey: `exam_${session._id}_${copy.type}_${examDate.toISOString().slice(0, 16)}`,
      title: copy.title,
      description: copy.body,
      category: "exam",
      type: copy.type,
      relatedId: session._id,
      relatedType: "studySession",
      scheduledFor: triggerDate.toISOString(),
    });
  }

  // Schedule a daily prep reminder at user's preferred time if enabled
  if (prefs.examPrepReminders && granted) {
    const [prefHour, prefMin] = String(prefs.preferredTime || "09:00").split(":").map(Number);
    const prepDate = new Date();
    prepDate.setHours(Number.isFinite(prefHour) ? prefHour : 9, Number.isFinite(prefMin) ? prefMin : 0, 0, 0);
    if (prepDate.getTime() <= Date.now()) {
      prepDate.setDate(prepDate.getDate() + 1);
    }
    if (prepDate.getTime() < examDate.getTime()) {
      const daysLeft = Math.max(1, Math.ceil((examDate.getTime() - prepDate.getTime()) / 86400000));
      const id = await scheduleLocalNotification({
        title: `Prep Goal: ${session.subject} (${daysLeft}d left)`,
        body: `Your ${session.subject} exam is approaching. Today's goal: Complete 2 chapters and revise key formulas.`,
        triggerDate: prepDate,
        channelId: EXAM_CHANNEL,
        data: { route: "/planner", relatedId: session._id, type: "exam_prep" },
        prefs,
      });
      if (id) scheduledIds.push(id);
    }
  }

  if (scheduledIds.length > 0) {
    const map = await loadScheduledMap();
    map[itemKey] = scheduledIds;
    await saveScheduledMap(map);
  }

  return createdRecords;
}

// Check overdue tasks and return deduplicated overdue records (at most once per day per task)
export async function checkOverdueAssignments(tasks = [], prefs = DEFAULT_NOTIFICATION_PREFS) {
  if (!prefs.overdueNotifications) return [];

  const now = Date.now();
  const todayKey = new Date().toISOString().slice(0, 10);

  let notifiedLog = {};
  try {
    const raw = await AsyncStorage.getItem(OVERDUE_LOG_KEY);
    notifiedLog = raw ? JSON.parse(raw) : {};
  } catch {
    notifiedLog = {};
  }

  const overdueTasks = tasks.filter((task) => {
    if (!task?._id || task.status === "completed") return false;
    const deadline = parseLocalDateTime(task.dueDate, task.dueTime || "23:59");
    return deadline && deadline.getTime() < now;
  });

  if (overdueTasks.length === 0) return [];

  const newRecords = [];
  const newlyTriggeredTitles = [];

  for (const task of overdueTasks) {
    const logKey = `${task._id}_${todayKey}`;
    if (notifiedLog[logKey]) continue;

    notifiedLog[logKey] = true;
    const subjectLabel = task.subject && task.subject !== "General" ? `${task.subject} ` : "";
    const title = `Overdue: ${task.title}`;
    const body = `You have an overdue ${subjectLabel}assignment (${task.dueDate}). Complete it as soon as possible!`;

    newRecords.push({
      dedupeKey: `overdue_${task._id}_${todayKey}`,
      title,
      description: body,
      category: "overdue",
      type: "overdue",
      relatedId: task._id,
      relatedType: "task",
      scheduledFor: new Date().toISOString(),
    });
    newlyTriggeredTitles.push(task.title);
  }

  if (newlyTriggeredTitles.length > 0) {
    try {
      await AsyncStorage.setItem(OVERDUE_LOG_KEY, JSON.stringify(notifiedLog));
    } catch {
      // Ignore storage error
    }

    const summaryTitle =
      overdueTasks.length === 1
        ? `Overdue Assignment: ${newlyTriggeredTitles[0]}`
        : `${overdueTasks.length} Overdue Assignments`;
    const summaryBody =
      overdueTasks.length === 1
        ? `Your assignment "${newlyTriggeredTitles[0]}" is past its deadline. Submit or reschedule it.`
        : `You have ${overdueTasks.length} overdue assignments waiting. Tap to review and complete them.`;

    await fireImmediateLocalNotification({
      title: summaryTitle,
      body: summaryBody,
      channelId: OVERDUE_CHANNEL,
      data: { route: "/notifications", type: "overdue" },
      prefs,
    });
  }

  return newRecords;
}
