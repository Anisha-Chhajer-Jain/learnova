import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Network from "expo-network";
import api from "./api";

const ACTIVE_SESSION_KEY = "learnova_active_focus_session";
const SYNC_QUEUE_KEY = "learnova_focus_sync_queue";
const HISTORY_CACHE_KEY = "learnova_focus_history_cache";

export async function loadActiveFocusSession() {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function saveActiveFocusSession(session) {
  try {
    if (!session) {
      await AsyncStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    await AsyncStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export async function loadLocalFocusHistory() {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveLocalFocusHistory(sessions) {
  try {
    await AsyncStorage.setItem(HISTORY_CACHE_KEY, JSON.stringify(sessions.slice(0, 200)));
  } catch {
    // Ignore storage errors
  }
}

export async function upsertLocalFocusHistory(record) {
  const existing = await loadLocalFocusHistory();
  const filtered = existing.filter(
    (item) =>
      item.clientSessionId !== record.clientSessionId &&
      (!record._id || item._id !== record._id),
  );
  const next = [record, ...filtered].sort(
    (a, b) => new Date(b.startTime) - new Date(a.startTime),
  );
  await saveLocalFocusHistory(next);
  return next;
}

export async function loadSyncQueue() {
  try {
    const raw = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function enqueueFocusSync(record) {
  const queue = await loadSyncQueue();
  const withoutDuplicate = queue.filter(
    (item) => item.clientSessionId !== record.clientSessionId,
  );
  const next = [...withoutDuplicate, record];
  await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(next));
  return next;
}

export async function isOnline() {
  try {
    const state = await Network.getNetworkStateAsync();
    if (state.isConnected === false) return false;
    if (state.isInternetReachable === false) return false;
    return true;
  } catch {
    return true;
  }
}

export async function syncPendingFocusSessions() {
  const queue = await loadSyncQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const online = await isOnline();
  if (!online) return { synced: 0, remaining: queue.length };

  const remaining = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const response = await api.post("/focus-sessions", {
        clientSessionId: item.clientSessionId,
        studySessionId: item.studySessionId || null,
        subject: item.subject,
        task: item.task,
        plannedDuration: item.plannedDuration,
        actualDuration: item.actualDuration,
        actualSeconds: item.actualSeconds,
        breakDuration: item.breakDuration,
        startTime: item.startTime,
        endTime: item.endTime,
        status: item.status,
        strictModeEnabled: item.strictModeEnabled,
        markPlannerComplete: item.markPlannerComplete,
      });

      if (response.data?.focusSession) {
        await upsertLocalFocusHistory({
          ...response.data.focusSession,
          pendingSync: false,
        });
      }
      synced += 1;
    } catch (err) {
      // Keep in queue if network/server error; drop only if 400 validation error
      const status = err?.response?.status;
      if (status && status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429) {
        continue;
      }
      remaining.push(item);
    }
  }

  await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(remaining));
  return { synced, remaining: remaining.length };
}

function toDayKey(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function computeLocalFocusStats(sessions = []) {
  const finished = sessions.filter((s) => s.status === "completed" || s.status === "interrupted");
  const completed = sessions.filter((s) => s.status === "completed");
  const interrupted = sessions.filter((s) => s.status === "interrupted");

  const totalFocusedMinutes = finished.reduce(
    (sum, s) => sum + (Number(s.actualDuration) || 0),
    0,
  );

  const averageSessionDuration = finished.length
    ? Math.round(totalFocusedMinutes / finished.length)
    : 0;

  const longestSessionMinutes = finished.reduce(
    (max, s) => Math.max(max, Number(s.actualDuration) || 0),
    0,
  );

  const todayKey = toDayKey(new Date());
  const dailyFocusMinutes = finished
    .filter((s) => toDayKey(s.endTime || s.startTime) === todayKey)
    .reduce((sum, s) => sum + (Number(s.actualDuration) || 0), 0);

  const dayTotals = new Map();
  const dailyBreakdown = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = toDayKey(d);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    dayTotals.set(key, { date: key, label, minutes: 0 });
  }

  for (const s of finished) {
    const key = toDayKey(s.endTime || s.startTime);
    if (key && dayTotals.has(key)) {
      dayTotals.get(key).minutes += Number(s.actualDuration) || 0;
    }
  }

  let weeklyFocusMinutes = 0;
  for (const entry of dayTotals.values()) {
    entry.minutes = Math.round(entry.minutes);
    weeklyFocusMinutes += entry.minutes;
    dailyBreakdown.push(entry);
  }

  const subjectMap = new Map();
  for (const s of finished) {
    const subj = s.subject || "General Study";
    if (!subjectMap.has(subj)) {
      subjectMap.set(subj, { subject: subj, minutes: 0, sessions: 0, completed: 0 });
    }
    const item = subjectMap.get(subj);
    item.minutes += Number(s.actualDuration) || 0;
    item.sessions += 1;
    if (s.status === "completed") item.completed += 1;
  }

  const subjectStats = Array.from(subjectMap.values())
    .map((item) => ({ ...item, minutes: Math.round(item.minutes) }))
    .sort((a, b) => b.minutes - a.minutes);

  // Streaks
  const daySet = new Set();
  for (const s of completed) {
    const key = toDayKey(s.endTime || s.startTime);
    if (key) daySet.add(key);
  }

  let bestStreak = 0;
  let currentStreak = 0;
  if (daySet.size > 0) {
    const sortedDays = Array.from(daySet).sort();
    bestStreak = 1;
    let running = 1;
    for (let i = 1; i < sortedDays.length; i += 1) {
      const prev = new Date(`${sortedDays[i - 1]}T00:00:00`);
      const curr = new Date(`${sortedDays[i]}T00:00:00`);
      if (Math.round((curr - prev) / 86400000) === 1) {
        running += 1;
        if (running > bestStreak) bestStreak = running;
      } else {
        running = 1;
      }
    }

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    let cursor = null;
    if (daySet.has(toDayKey(today))) cursor = new Date(`${toDayKey(today)}T00:00:00`);
    else if (daySet.has(toDayKey(yesterday))) cursor = new Date(`${toDayKey(yesterday)}T00:00:00`);

    while (cursor && daySet.has(toDayKey(cursor))) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  return {
    totalSessions: finished.length,
    completedSessions: completed.length,
    interruptedSessions: interrupted.length,
    totalFocusedMinutes: Math.round(totalFocusedMinutes),
    averageSessionDuration,
    dailyFocusMinutes: Math.round(dailyFocusMinutes),
    weeklyFocusMinutes: Math.round(weeklyFocusMinutes),
    longestSessionMinutes: Math.round(longestSessionMinutes),
    currentStreak,
    bestStreak,
    dailyBreakdown,
    subjectStats,
  };
}
