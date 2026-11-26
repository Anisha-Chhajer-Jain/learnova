import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import {
  loadActiveFocusSession,
  saveActiveFocusSession,
  enqueueFocusSync,
  syncPendingFocusSessions,
  upsertLocalFocusHistory,
} from "../services/focusStorage";
import {
  cancelFocusNotification,
  configureFocusNotifications,
  scheduleFocusCompletionNotification,
} from "../services/focusNotifications";
import { playCompletionSound, triggerFocusHaptic } from "../utils/focusFeedback";

const FocusContext = createContext(null);

function createClientId() {
  return `focus_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function computeRemainingMs(session, now = Date.now()) {
  if (!session) return 0;
  if (session.status === "paused" || session.status === "break_paused") {
    return Math.max(0, Number(session.pausedRemainingMs) || 0);
  }
  if (session.status === "completed" || session.status === "break_completed") {
    return 0;
  }
  if (!session.expectedEndTimestamp) return 0;
  return Math.max(0, session.expectedEndTimestamp - now);
}

export function FocusProvider({ children }) {
  const [activeSession, setActiveSession] = useState(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  const sessionRef = useRef(null);
  const finalizingRef = useRef(false);

  const setSessionState = useCallback(async (nextSession) => {
    sessionRef.current = nextSession;
    setActiveSession(nextSession);
    setRemainingMs(computeRemainingMs(nextSession));
    await saveActiveFocusSession(nextSession);
  }, []);

  const finalizeFocusCompletion = useCallback(
    async (session) => {
      if (!session || finalizingRef.current) return;
      finalizingRef.current = true;
      try {
        await cancelFocusNotification();

        const completedAt = new Date().toISOString();
        const plannedSeconds = Math.max(60, Math.round((session.plannedMinutes || 25) * 60));

        const record = {
          clientSessionId: session.clientSessionId,
          studySessionId: session.studySessionId || null,
          subject: session.subject || "General Study",
          task: session.task || "",
          plannedDuration: session.plannedMinutes,
          actualDuration: session.plannedMinutes,
          actualSeconds: plannedSeconds,
          breakDuration: session.breakMinutes || 5,
          startTime: new Date(session.startTimestamp).toISOString(),
          endTime: completedAt,
          status: "completed",
          strictModeEnabled: Boolean(session.strictModeEnabled),
          markPlannerComplete: Boolean(session.markPlannerComplete),
          pendingSync: true,
        };

        await upsertLocalFocusHistory(record);
        await enqueueFocusSync(record);
        syncPendingFocusSessions().catch(() => {});

        if (session.soundEnabled) {
          playCompletionSound();
        }
        if (session.hapticsEnabled) {
          triggerFocusHaptic("success");
        }

        const next = {
          ...session,
          status: "completed",
          completedAt,
          expectedEndTimestamp: null,
          pausedRemainingMs: 0,
        };
        await setSessionState(next);
      } finally {
        finalizingRef.current = false;
      }
    },
    [setSessionState],
  );

  const finalizeBreakCompletion = useCallback(
    async (session) => {
      if (!session || finalizingRef.current) return;
      finalizingRef.current = true;
      try {
        await cancelFocusNotification();
        if (session.soundEnabled) playCompletionSound();
        if (session.hapticsEnabled) triggerFocusHaptic("success");

        const next = {
          ...session,
          status: "break_completed",
          expectedEndTimestamp: null,
          pausedRemainingMs: 0,
        };
        await setSessionState(next);
      } finally {
        finalizingRef.current = false;
      }
    },
    [setSessionState],
  );

  // Hydrate persisted active session on app mount / restart
  useEffect(() => {
    let active = true;
    configureFocusNotifications();

    (async () => {
      const saved = await loadActiveFocusSession();
      if (!active) return;

      if (saved) {
        const left = computeRemainingMs(saved, Date.now());
        if (saved.status === "running" && left <= 0) {
          await finalizeFocusCompletion(saved);
        } else if (saved.status === "break_running" && left <= 0) {
          await finalizeBreakCompletion(saved);
        } else {
          sessionRef.current = saved;
          setActiveSession(saved);
          setRemainingMs(left);
        }
      }
      setHydrated(true);
      syncPendingFocusSessions().catch(() => {});
    })();

    return () => {
      active = false;
    };
  }, [finalizeBreakCompletion, finalizeFocusCompletion]);

  // Recalculate timer accurately when returning from background
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        const current = sessionRef.current;
        if (current) {
          const left = computeRemainingMs(current, Date.now());
          setRemainingMs(left);
          if (current.status === "running" && left <= 0) {
            finalizeFocusCompletion(current);
          } else if (current.status === "break_running" && left <= 0) {
            finalizeBreakCompletion(current);
          }
        }
        syncPendingFocusSessions().catch(() => {});
      }
    });
    return () => subscription.remove();
  }, [finalizeBreakCompletion, finalizeFocusCompletion]);

  // UI tick interval (calculations always use Date.now() vs expectedEndTimestamp)
  useEffect(() => {
    if (!activeSession) return;
    if (activeSession.status !== "running" && activeSession.status !== "break_running") {
      setRemainingMs(computeRemainingMs(activeSession));
      return;
    }

    const timer = setInterval(() => {
      const current = sessionRef.current;
      if (!current) return;
      const left = computeRemainingMs(current, Date.now());
      setRemainingMs(left);

      if (current.status === "running" && left <= 0) {
        finalizeFocusCompletion(current);
      } else if (current.status === "break_running" && left <= 0) {
        finalizeBreakCompletion(current);
      }
    }, 500);

    return () => clearInterval(timer);
  }, [activeSession, finalizeBreakCompletion, finalizeFocusCompletion]);

  const startSession = useCallback(
    async (config) => {
      const current = sessionRef.current;
      if (current && (current.status === "running" || current.status === "paused")) {
        throw new Error("A focus session is already in progress. Finish or exit it before starting a new one.");
      }

      const plannedMinutes = Math.min(480, Math.max(1, Math.round(Number(config.plannedMinutes) || 25)));
      const breakMinutes = Math.min(60, Math.max(1, Math.round(Number(config.breakMinutes) || 5)));
      const now = Date.now();
      const durationMs = plannedMinutes * 60 * 1000;

      const session = {
        clientSessionId: createClientId(),
        studySessionId: config.studySessionId || null,
        subject: config.subject?.trim() || "General Study",
        task: config.task?.trim() || "",
        plannedMinutes,
        breakMinutes,
        startTimestamp: now,
        expectedEndTimestamp: now + durationMs,
        pausedRemainingMs: 0,
        accumulatedPausedMs: 0,
        lastPausedAt: null,
        status: "running",
        strictModeEnabled: Boolean(config.strictModeEnabled),
        soundEnabled: config.soundEnabled !== false,
        hapticsEnabled: config.hapticsEnabled !== false,
        notificationsEnabled: config.notificationsEnabled !== false,
        markPlannerComplete: Boolean(config.markPlannerComplete),
      };

      if (session.hapticsEnabled) {
        triggerFocusHaptic("medium");
      }

      if (session.notificationsEnabled) {
        await scheduleFocusCompletionNotification({
          secondsFromNow: plannedMinutes * 60,
          subject: session.subject,
          task: session.task,
          isBreak: false,
        });
      }

      await setSessionState(session);
      return session;
    },
    [setSessionState],
  );

  const pauseSession = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return;
    if (current.status !== "running" && current.status !== "break_running") return;

    const now = Date.now();
    const left = computeRemainingMs(current, now);
    await cancelFocusNotification();

    if (current.hapticsEnabled) {
      triggerFocusHaptic("light");
    }

    await setSessionState({
      ...current,
      status: current.status === "break_running" ? "break_paused" : "paused",
      pausedRemainingMs: left,
      expectedEndTimestamp: null,
      lastPausedAt: now,
    });
  }, [setSessionState]);

  const resumeSession = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return;
    if (current.status !== "paused" && current.status !== "break_paused") return;

    const now = Date.now();
    const left = Math.max(1000, Number(current.pausedRemainingMs) || 0);
    const isBreak = current.status === "break_paused";
    const pausedDelta = current.lastPausedAt ? Math.max(0, now - current.lastPausedAt) : 0;

    if (current.hapticsEnabled) {
      triggerFocusHaptic("light");
    }

    if (current.notificationsEnabled) {
      await scheduleFocusCompletionNotification({
        secondsFromNow: Math.ceil(left / 1000),
        subject: current.subject,
        task: current.task,
        isBreak,
      });
    }

    await setSessionState({
      ...current,
      status: isBreak ? "break_running" : "running",
      expectedEndTimestamp: now + left,
      pausedRemainingMs: 0,
      accumulatedPausedMs: (current.accumulatedPausedMs || 0) + pausedDelta,
      lastPausedAt: null,
    });
  }, [setSessionState]);

  const finishSessionEarly = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return;

    await cancelFocusNotification();

    if (current.status === "break_running" || current.status === "break_paused" || current.status === "break_completed" || current.status === "completed") {
      await setSessionState(null);
      return;
    }

    const now = Date.now();
    const left = computeRemainingMs(current, now);
    const totalMs = (current.plannedMinutes || 25) * 60 * 1000;
    const focusedMs = Math.max(0, totalMs - left);
    const actualSeconds = Math.round(focusedMs / 1000);
    const actualMinutes = Math.round((actualSeconds / 60) * 10) / 10;

    const record = {
      clientSessionId: current.clientSessionId,
      studySessionId: current.studySessionId || null,
      subject: current.subject || "General Study",
      task: current.task || "",
      plannedDuration: current.plannedMinutes,
      actualDuration: actualMinutes,
      actualSeconds,
      breakDuration: current.breakMinutes || 5,
      startTime: new Date(current.startTimestamp).toISOString(),
      endTime: new Date(now).toISOString(),
      status: "interrupted",
      strictModeEnabled: Boolean(current.strictModeEnabled),
      markPlannerComplete: false,
      pendingSync: true,
    };

    await upsertLocalFocusHistory(record);
    await enqueueFocusSync(record);
    syncPendingFocusSessions().catch(() => {});

    if (current.hapticsEnabled) {
      triggerFocusHaptic("warning");
    }

    await setSessionState(null);
  }, [setSessionState]);

  const completeSessionNow = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return;
    if (current.status === "running" || current.status === "paused") {
      const now = Date.now();
      const left = computeRemainingMs(current, now);
      const totalMs = (current.plannedMinutes || 25) * 60 * 1000;
      const focusedMs = Math.max(0, totalMs - left);
      const actualSeconds = Math.max(1, Math.round(focusedMs / 1000));
      const actualMinutes = Math.max(1, Math.round(actualSeconds / 60));

      await cancelFocusNotification();

      const record = {
        clientSessionId: current.clientSessionId,
        studySessionId: current.studySessionId || null,
        subject: current.subject || "General Study",
        task: current.task || "",
        plannedDuration: current.plannedMinutes,
        actualDuration: actualMinutes,
        actualSeconds,
        breakDuration: current.breakMinutes || 5,
        startTime: new Date(current.startTimestamp).toISOString(),
        endTime: new Date(now).toISOString(),
        status: "completed",
        strictModeEnabled: Boolean(current.strictModeEnabled),
        markPlannerComplete: Boolean(current.markPlannerComplete),
        pendingSync: true,
      };

      await upsertLocalFocusHistory(record);
      await enqueueFocusSync(record);
      syncPendingFocusSessions().catch(() => {});

      if (current.soundEnabled) playCompletionSound();
      if (current.hapticsEnabled) triggerFocusHaptic("success");

      await setSessionState({
        ...current,
        status: "completed",
        completedActualMinutes: actualMinutes,
        expectedEndTimestamp: null,
        pausedRemainingMs: 0,
      });
    }
  }, [setSessionState]);

  const startBreak = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return;

    const breakMinutes = Math.min(60, Math.max(1, Number(current.breakMinutes) || 5));
    const now = Date.now();
    const breakMs = breakMinutes * 60 * 1000;

    if (current.notificationsEnabled) {
      await scheduleFocusCompletionNotification({
        secondsFromNow: breakMinutes * 60,
        subject: current.subject,
        task: current.task,
        isBreak: true,
      });
    }

    await setSessionState({
      ...current,
      status: "break_running",
      breakStartTimestamp: now,
      expectedEndTimestamp: now + breakMs,
      pausedRemainingMs: 0,
    });
  }, [setSessionState]);

  const clearSession = useCallback(async () => {
    await cancelFocusNotification();
    await setSessionState(null);
  }, [setSessionState]);

  const totalDurationMs = useMemo(() => {
    if (!activeSession) return 0;
    const isBreak =
      activeSession.status === "break_running" ||
      activeSession.status === "break_paused" ||
      activeSession.status === "break_completed";
    const mins = isBreak ? (activeSession.breakMinutes || 5) : (activeSession.plannedMinutes || 25);
    return mins * 60 * 1000;
  }, [activeSession]);

  const progress = useMemo(() => {
    if (!totalDurationMs) return 0;
    const ratio = 1 - remainingMs / totalDurationMs;
    return Math.min(1, Math.max(0, ratio));
  }, [remainingMs, totalDurationMs]);

  const value = useMemo(
    () => ({
      hydrated,
      activeSession,
      remainingMs,
      totalDurationMs,
      progress,
      hasActiveSession: Boolean(
        activeSession &&
          (activeSession.status === "running" ||
            activeSession.status === "paused" ||
            activeSession.status === "break_running" ||
            activeSession.status === "break_paused"),
      ),
      isRunning: activeSession?.status === "running" || activeSession?.status === "break_running",
      isPaused: activeSession?.status === "paused" || activeSession?.status === "break_paused",
      isBreak:
        activeSession?.status === "break_running" ||
        activeSession?.status === "break_paused" ||
        activeSession?.status === "break_completed",
      isCompleted:
        activeSession?.status === "completed" || activeSession?.status === "break_completed",
      startSession,
      pauseSession,
      resumeSession,
      finishSessionEarly,
      completeSessionNow,
      startBreak,
      clearSession,
      syncNow: syncPendingFocusSessions,
    }),
    [
      hydrated,
      activeSession,
      remainingMs,
      totalDurationMs,
      progress,
      startSession,
      pauseSession,
      resumeSession,
      finishSessionEarly,
      completeSessionNow,
      startBreak,
      clearSession,
    ],
  );

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

export function useFocus() {
  const ctx = useContext(FocusContext);
  if (!ctx) {
    throw new Error("useFocus must be used inside FocusProvider");
  }
  return ctx;
}
