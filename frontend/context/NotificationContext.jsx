import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "../services/api";
import { useAuth } from "./AuthContext";
import {
  DEFAULT_NOTIFICATION_PREFS,
  cancelScheduledRemindersForItem,
  checkOverdueAssignments,
  fireImmediateLocalNotification,
  scheduleAssignmentReminders,
  scheduleExamReminders,
} from "../services/studyNotifications";

const PREFS_STORAGE_KEY = "learnova_notification_preferences";
const NOTIFS_CACHE_KEY = "learnova_notifications_cache";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [preferences, setPreferences] = useState(DEFAULT_NOTIFICATION_PREFS);
  const [loading, setLoading] = useState(false);

  const loadLocalPrefs = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setPreferences({ ...DEFAULT_NOTIFICATION_PREFS, ...parsed });
      }
    } catch {
      // Keep defaults
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [listRes, prefsRes] = await Promise.all([
        api.get("/notifications"),
        api.get("/notifications/preferences"),
      ]);

      const list = listRes.data?.notifications || [];
      setNotifications(list);
      setUnreadCount(listRes.data?.unreadCount ?? list.filter((n) => !n.isRead).length);
      await AsyncStorage.setItem(NOTIFS_CACHE_KEY, JSON.stringify(list.slice(0, 100)));

      if (prefsRes.data?.preferences) {
        const merged = { ...DEFAULT_NOTIFICATION_PREFS, ...prefsRes.data.preferences };
        setPreferences(merged);
        await AsyncStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(merged));
      }
    } catch {
      // Offline fallback from local cache
      try {
        const cached = await AsyncStorage.getItem(NOTIFS_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          setNotifications(parsed);
          setUnreadCount(parsed.filter((n) => !n.isRead).length);
        }
      } catch {
        // Ignore
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadLocalPrefs();
  }, [loadLocalPrefs]);

  useEffect(() => {
    if (user) {
      refreshNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [user, refreshNotifications]);

  const recordNotification = useCallback(async (payload) => {
    if (!user) return null;
    try {
      const res = await api.post("/notifications", payload);
      return res.data?.notification || null;
    } catch {
      return null;
    }
  }, [user]);

  const notifyNewAssignment = useCallback(
    async (task) => {
      if (!task?._id) return;
      if (preferences.assignmentReminders) {
        const subjectText = task.subject && task.subject !== "General" ? `${task.subject} ` : "";
        const title = `New Assignment Added: ${task.title}`;
        const body = `Your ${subjectText}assignment is due on ${task.dueDate || "soon"}.${task.description ? ` ${task.description}` : ""}`;

        await fireImmediateLocalNotification({
          title,
          body,
          channelId: "assignments",
          data: { route: "/tasks", relatedId: task._id, type: "new_assignment" },
          prefs: preferences,
        });

        await recordNotification({
          dedupeKey: `new_task_${task._id}`,
          title,
          description: body,
          category: "assignment",
          type: "new_assignment",
          relatedId: task._id,
          relatedType: "task",
        });
      }

      const scheduledRecords = await scheduleAssignmentReminders(task, preferences);
      for (const rec of scheduledRecords) {
        await recordNotification(rec);
      }
      await refreshNotifications();
    },
    [preferences, recordNotification, refreshNotifications],
  );

  const rescheduleTaskReminders = useCallback(
    async (task) => {
      if (!task?._id) return;
      if (task.status === "completed") {
        await cancelScheduledRemindersForItem(`task_${task._id}`);
        await recordNotification({
          dedupeKey: `completed_task_${task._id}`,
          title: `Completed: ${task.title}`,
          description: `Great job! You finished "${task.title}". Pending reminders were cancelled.`,
          category: "completed",
          type: "task_completed",
          relatedId: task._id,
          relatedType: "task",
        });
        await refreshNotifications();
        return;
      }

      const records = await scheduleAssignmentReminders(task, preferences);
      for (const rec of records) {
        await recordNotification(rec);
      }
      await refreshNotifications();
    },
    [preferences, recordNotification, refreshNotifications],
  );

  const cancelTaskReminders = useCallback(async (taskId) => {
    if (!taskId) return;
    await cancelScheduledRemindersForItem(`task_${taskId}`);
  }, []);

  const rescheduleExamReminders = useCallback(
    async (session) => {
      if (!session?._id) return;
      const records = await scheduleExamReminders(session, preferences);
      for (const rec of records) {
        await recordNotification(rec);
      }
      await refreshNotifications();
    },
    [preferences, recordNotification, refreshNotifications],
  );

  const cancelExamReminders = useCallback(async (sessionId) => {
    if (!sessionId) return;
    await cancelScheduledRemindersForItem(`exam_${sessionId}`);
  }, []);

  const syncOverdueTasks = useCallback(
    async (tasks) => {
      const overdueRecords = await checkOverdueAssignments(tasks, preferences);
      if (overdueRecords.length > 0) {
        for (const rec of overdueRecords) {
          await recordNotification(rec);
        }
        await refreshNotifications();
      }
    },
    [preferences, recordNotification, refreshNotifications],
  );

  const markAsRead = useCallback(async (id) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(next.filter((n) => !n.isRead).length);
      return next;
    });
    try {
      await api.patch(`/notifications/${id}/read`);
    } catch {
      // Ignore offline error
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await api.patch("/notifications/read-all");
    } catch {
      // Ignore
    }
  }, []);

  const deleteNotification = useCallback(async (id) => {
    setNotifications((prev) => {
      const next = prev.filter((n) => n._id !== id);
      setUnreadCount(next.filter((n) => !n.isRead).length);
      return next;
    });
    try {
      await api.delete(`/notifications/${id}`);
    } catch {
      // Ignore
    }
  }, []);

  const clearAllNotifications = useCallback(async () => {
    setNotifications([]);
    setUnreadCount(0);
    try {
      await api.delete("/notifications");
    } catch {
      // Ignore
    }
  }, []);

  const updatePreferences = useCallback(async (nextPrefs) => {
    const merged = { ...DEFAULT_NOTIFICATION_PREFS, ...nextPrefs };
    setPreferences(merged);
    await AsyncStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(merged));
    try {
      await api.put("/notifications/preferences", merged);
    } catch {
      // Saved locally even if offline
    }
    return merged;
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      preferences,
      loading,
      refreshNotifications,
      notifyNewAssignment,
      rescheduleTaskReminders,
      cancelTaskReminders,
      rescheduleExamReminders,
      cancelExamReminders,
      syncOverdueTasks,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      clearAllNotifications,
      updatePreferences,
    }),
    [
      notifications,
      unreadCount,
      preferences,
      loading,
      refreshNotifications,
      notifyNewAssignment,
      rescheduleTaskReminders,
      cancelTaskReminders,
      rescheduleExamReminders,
      cancelExamReminders,
      syncOverdueTasks,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      clearAllNotifications,
      updatePreferences,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used inside NotificationProvider");
  }
  return ctx;
}
