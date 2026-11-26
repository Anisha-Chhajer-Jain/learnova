import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import { useAuth } from "../../context/AuthContext";
import useRemoteList from "../../hooks/useRemoteList";
import useResponsive from "../../hooks/useResponsive";
import useFocusTimer, { formatClockTime, formatCountdown } from "../../hooks/useFocusTimer";
import {
  isDailyFocusReminderEnabled,
  requestFocusNotificationPermission,
  scheduleDailyFocusReminder,
  cancelDailyFocusReminder,
} from "../../services/focusNotifications";
import ScreenHeader from "../../components/ScreenHeader";
import colors from "../../constants/theme";

const FOCUS_PRESETS = [25, 45, 60, 90];
const BREAK_PRESETS = [5, 10, 15];
const DEFAULT_SUBJECTS = ["Mathematics", "Physics", "Computer Science", "Chemistry", "Revision"];

export default function FocusSetupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer, isWide, modalMaxWidth } = useResponsive();
  const userId = user?.id || user?._id;

  const { items: plannedSessions } = useRemoteList("/study-sessions", "studySessions", userId);
  const {
    activeSession,
    hasActiveSession,
    remainingMs,
    startSession,
  } = useFocusTimer();

  const [subject, setSubject] = useState("");
  const [task, setTask] = useState("");
  const [linkedStudySessionId, setLinkedStudySessionId] = useState(null);
  const [markPlannerComplete, setMarkPlannerComplete] = useState(true);

  const [selectedMinutes, setSelectedMinutes] = useState(25);
  const [isCustomDuration, setIsCustomDuration] = useState(false);
  const [customInput, setCustomInput] = useState("30");
  const [breakMinutes, setBreakMinutes] = useState(5);

  const [strictMode, setStrictMode] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [dailyReminder, setDailyReminder] = useState(false);

  const [error, setError] = useState("");
  const [showStrictGuide, setShowStrictGuide] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);
  const [starting, setStarting] = useState(false);

  // Pre-fill when navigated from Planner
  useEffect(() => {
    if (params?.subject) setSubject(String(params.subject));
    if (params?.task) setTask(String(params.task));
    if (params?.studySessionId) setLinkedStudySessionId(String(params.studySessionId));
    if (params?.plannedMinutes) {
      const parsed = Number(params.plannedMinutes);
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 480) {
        if (FOCUS_PRESETS.includes(parsed)) {
          setIsCustomDuration(false);
          setSelectedMinutes(parsed);
        } else {
          setIsCustomDuration(true);
          setCustomInput(String(Math.round(parsed)));
        }
      }
    }
  }, [params?.plannedMinutes, params?.studySessionId, params?.subject, params?.task]);

  useEffect(() => {
    isDailyFocusReminderEnabled().then(setDailyReminder).catch(() => {});
  }, []);

  const subjectChips = useMemo(() => {
    const fromPlanner = plannedSessions
      .map((s) => s.subject?.trim())
      .filter(Boolean);
    const merged = Array.from(new Set([...fromPlanner, ...DEFAULT_SUBJECTS]));
    return merged.slice(0, 8);
  }, [plannedSessions]);

  const effectiveMinutes = useMemo(() => {
    if (!isCustomDuration) return selectedMinutes;
    const parsed = Number(customInput.trim());
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) return null;
    if (parsed < 1 || parsed > 480) return null;
    return parsed;
  }, [customInput, isCustomDuration, selectedMinutes]);

  const expectedCompletionText = useMemo(() => {
    if (!effectiveMinutes) return "Enter a valid duration (1–480 min)";
    const endTs = Date.now() + effectiveMinutes * 60 * 1000;
    return formatClockTime(endTs);
  }, [effectiveMinutes]);

  function handleReset() {
    setSubject("");
    setTask("");
    setLinkedStudySessionId(null);
    setSelectedMinutes(25);
    setIsCustomDuration(false);
    setCustomInput("30");
    setBreakMinutes(5);
    setStrictMode(true);
    setSoundEnabled(true);
    setHapticsEnabled(true);
    setNotificationsEnabled(true);
    setError("");
  }

  async function handleToggleDailyReminder(nextValue) {
    setDailyReminder(nextValue);
    if (nextValue) {
      const ok = await scheduleDailyFocusReminder(19, 0);
      if (!ok) {
        setDailyReminder(false);
        setError("Notification permission was not granted. Timer features still work normally.");
      }
    } else {
      await cancelDailyFocusReminder();
    }
  }

  async function launchSession() {
    if (!effectiveMinutes) {
      setError("Please enter a valid custom duration between 1 and 480 minutes.");
      return;
    }

    if (hasActiveSession) {
      router.push("/focus-session");
      return;
    }

    setStarting(true);
    setError("");
    try {
      if (notificationsEnabled) {
        await requestFocusNotificationPermission();
      }

      await startSession({
        subject: subject.trim() || "General Study",
        task: task.trim(),
        studySessionId: linkedStudySessionId,
        plannedMinutes: effectiveMinutes,
        breakMinutes,
        strictModeEnabled: strictMode,
        soundEnabled,
        hapticsEnabled,
        notificationsEnabled,
        markPlannerComplete: Boolean(linkedStudySessionId && markPlannerComplete),
      });

      setShowStrictGuide(false);
      router.push("/focus-session");
    } catch (err) {
      setError(err?.message || "Could not start focus session.");
    } finally {
      setStarting(false);
    }
  }

  function handleStartPress() {
    setError("");
    if (hasActiveSession) {
      router.push("/focus-session");
      return;
    }
    if (!effectiveMinutes) {
      setError("Please enter a valid custom duration between 1 and 480 minutes.");
      return;
    }
    if (strictMode) {
      setShowStrictGuide(true);
      return;
    }
    launchSession();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          eyebrow="Deep Focus Mode"
          title="Focus Lock"
          description="Focus on your goals. Block out distractions. Make every minute count."
          action={
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/focus-stats")}
              style={styles.statsChip}
            >
              <FontAwesome5 name="chart-bar" size={13} color={colors.primary} />
              <Text style={styles.statsChipText}>Stats</Text>
            </Pressable>
          }
        />

        {hasActiveSession ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/focus-session")}
            style={styles.activeBanner}
          >
            <View style={styles.activeBannerCopy}>
              <Text style={styles.activeBannerKicker}>
                {activeSession?.status === "paused" ? "PAUSED SESSION" : "ACTIVE FOCUS SESSION"}
              </Text>
              <Text style={styles.activeBannerTitle}>
                {activeSession?.subject || "General Study"} • {formatCountdown(remainingMs)} left
              </Text>
            </View>
            <View style={styles.resumePill}>
              <Text style={styles.resumePillText}>Open</Text>
            </View>
          </Pressable>
        ) : null}

        {linkedStudySessionId ? (
          <View style={styles.linkedCard}>
            <View style={styles.linkedHeader}>
              <FontAwesome5 name="calendar-check" size={14} color={colors.primary} />
              <Text style={styles.linkedTitle}>Linked to Planner Session</Text>
            </View>
            <View style={styles.switchRowCompact}>
              <Text style={styles.linkedSub}>Mark planner session completed when timer finishes</Text>
              <Switch
                value={markPlannerComplete}
                onValueChange={setMarkPlannerComplete}
                trackColor={{ true: colors.primary }}
              />
            </View>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Subject (optional)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {subjectChips.map((item) => {
              const selected = subject.trim().toLowerCase() === item.toLowerCase();
              return (
                <Pressable
                  key={item}
                  onPress={() => setSubject(selected ? "" : item)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{item}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            placeholder="Or type a subject (e.g. Data Structures)"
            placeholderTextColor={colors.muted}
            style={styles.input}
            maxLength={100}
          />

          <Text style={[styles.sectionLabel, { marginTop: 14 }]}>Study Goal / Task</Text>
          <TextInput
            value={task}
            onChangeText={setTask}
            placeholder="What will you accomplish? (e.g. Finish 15 practice problems)"
            placeholderTextColor={colors.muted}
            style={[styles.input, styles.multilineInput]}
            multiline
            maxLength={300}
          />
          {!task.trim() ? (
            <Text style={styles.encourageText}>
              Tip: Setting a specific goal helps you stay locked in until the timer ends.
            </Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Focus Duration</Text>
          <View style={styles.pillGrid}>
            {FOCUS_PRESETS.map((mins) => {
              const active = !isCustomDuration && selectedMinutes === mins;
              return (
                <Pressable
                  key={mins}
                  onPress={() => {
                    setIsCustomDuration(false);
                    setSelectedMinutes(mins);
                    setError("");
                  }}
                  style={[styles.durationPill, active && styles.durationPillActive]}
                >
                  <Text style={[styles.durationText, active && styles.durationTextActive]}>
                    {mins}m
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => {
                setIsCustomDuration(true);
                setError("");
              }}
              style={[styles.durationPill, isCustomDuration && styles.durationPillActive]}
            >
              <Text style={[styles.durationText, isCustomDuration && styles.durationTextActive]}>
                Custom
              </Text>
            </Pressable>
          </View>

          {isCustomDuration ? (
            <View style={styles.customRow}>
              <TextInput
                value={customInput}
                onChangeText={setCustomInput}
                keyboardType="number-pad"
                placeholder="Minutes (1 - 480)"
                placeholderTextColor={colors.muted}
                style={[styles.input, styles.customInput]}
                maxLength={3}
              />
              <Text style={styles.customUnit}>minutes</Text>
            </View>
          ) : null}

          <Text style={[styles.sectionLabel, { marginTop: 16 }]}>Break Duration</Text>
          <View style={styles.pillGrid}>
            {BREAK_PRESETS.map((mins) => {
              const active = breakMinutes === mins;
              return (
                <Pressable
                  key={mins}
                  onPress={() => setBreakMinutes(mins)}
                  style={[styles.durationPill, active && styles.durationPillActive]}
                >
                  <Text style={[styles.durationText, active && styles.durationTextActive]}>
                    {mins}m
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.expectedBox}>
            <FontAwesome5 name="clock" size={14} color={colors.primary} />
            <Text style={styles.expectedLabel}>Expected completion:</Text>
            <Text style={styles.expectedValue}>{expectedCompletionText}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Focus Controls & Preferences</Text>

          <ToggleRow
            title="Strict Focus Mode"
            subtitle="Hides tabs, blocks in-app navigation, and requires confirmation to exit."
            value={strictMode}
            onValueChange={setStrictMode}
          />
          <ToggleRow
            title="Completion Sound"
            subtitle="Play a chime or alert when the timer finishes."
            value={soundEnabled}
            onValueChange={setSoundEnabled}
          />
          <ToggleRow
            title="Haptic Feedback"
            subtitle="Subtle vibration feedback on start, pause, and completion."
            value={hapticsEnabled}
            onValueChange={setHapticsEnabled}
          />
          <ToggleRow
            title="Completion Notification"
            subtitle="Notify you when focus or break ends, even in the background."
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
          />
          <ToggleRow
            title="Daily 7:00 PM Focus Reminder"
            subtitle="Optional daily nudge to start a study session."
            value={dailyReminder}
            onValueChange={handleToggleDailyReminder}
            isLast
          />

          <Pressable onPress={() => setShowAndroidGuide(true)} style={styles.guideLinkRow}>
            <FontAwesome5 name="shield-alt" size={13} color={colors.primary} />
            <Text style={styles.guideLinkText}>
              Android Screen Pinning & Do Not Disturb Guide
            </Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.actionRow}>
          <Pressable
            accessibilityRole="button"
            onPress={handleReset}
            disabled={hasActiveSession}
            style={[styles.resetButton, hasActiveSession && styles.disabledButton]}
          >
            <Text style={styles.resetButtonText}>Reset</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={handleStartPress}
            disabled={starting}
            style={styles.startButton}
          >
            <FontAwesome5 name="play" size={13} color="#ffffff" />
            <Text style={styles.startButtonText}>
              {hasActiveSession ? "Return to Active Session" : "Start Focus"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Strict Mode Explanation Modal before starting */}
      <Modal
        transparent
        visible={showStrictGuide}
        animationType="fade"
        onRequestClose={() => setShowStrictGuide(false)}
      >
        <View style={[styles.modalBackdrop, isWide && { alignItems: "center" }]}>
          <View style={[styles.modalCard, isWide && { maxWidth: modalMaxWidth, width: "100%" }]}>
            <Text style={styles.modalTitle}>Strict Focus Mode Enabled</Text>
            <Text style={styles.modalBody}>
              During your {effectiveMinutes}-minute session, Learnova will hide the bottom tab bar,
              restrict navigation to other screens, and ask for confirmation before ending early.
            </Text>
            <Text style={styles.modalNote}>
              Note: Normal Android apps cannot lock the operating system or block other apps. You can
              always exit via the Emergency Exit button, or optionally use Android Screen Pinning
              for extra device-level focus.
            </Text>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowStrictGuide(false)} style={styles.modalCancel}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={launchSession} style={styles.modalConfirm}>
                <Text style={styles.modalConfirmText}>Lock In & Start</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Optional Android Screen Pinning & DND Guide */}
      <Modal
        transparent
        visible={showAndroidGuide}
        animationType="fade"
        onRequestClose={() => setShowAndroidGuide(false)}
      >
        <View style={[styles.modalBackdrop, isWide && { alignItems: "center" }]}>
          <View style={[styles.modalCard, isWide && { maxWidth: modalMaxWidth, width: "100%" }]}>
            <Text style={styles.modalTitle}>Android Focus Tips</Text>
            <Text style={styles.modalHeading}>1. Android Screen Pinning (Optional)</Text>
            <Text style={styles.modalBody}>
              Open Settings → Security → App Pinning (or Screen Pinning) and turn it on. Then open
              Recents, tap the Learnova app icon, and choose Pin. Android controls pinning and lets
              you unpin anytime with your device gesture or PIN.
            </Text>
            <Text style={styles.modalHeading}>2. Do Not Disturb (Optional)</Text>
            <Text style={styles.modalBody}>
              Swipe down Android Quick Settings and tap Do Not Disturb to silence calls and social
              alerts while studying.
            </Text>
            <Pressable onPress={() => setShowAndroidGuide(false)} style={styles.modalConfirmFull}>
              <Text style={styles.modalConfirmText}>Got it</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function ToggleRow({ title, subtitle, value, onValueChange, isLast }) {
  return (
    <View style={[styles.toggleRow, !isLast && styles.toggleDivider]}>
      <View style={styles.toggleCopy}>
        <Text style={styles.toggleTitle}>{title}</Text>
        <Text style={styles.toggleSub}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: "#d4d6e4", true: colors.primary }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 20, paddingBottom: 36 },
  statsChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#eeedff",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  statsChipText: { color: colors.primaryDark, fontSize: 12, fontWeight: "800" },
  activeBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#1a153a",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  activeBannerCopy: { flex: 1, paddingRight: 10 },
  activeBannerKicker: { color: "#c4b5fd", fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  activeBannerTitle: { color: "#ffffff", fontSize: 15, fontWeight: "800", marginTop: 4 },
  resumePill: {
    backgroundColor: "#8b7bff",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  resumePillText: { color: "#ffffff", fontSize: 12, fontWeight: "800" },
  linkedCard: {
    backgroundColor: "#eeedff",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#d8d4ff",
  },
  linkedHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  linkedTitle: { color: colors.primaryDark, fontSize: 13, fontWeight: "800" },
  switchRowCompact: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    gap: 10,
  },
  linkedSub: { flex: 1, color: colors.text, fontSize: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 14,
  },
  sectionLabel: { color: colors.text, fontSize: 13, fontWeight: "800", marginBottom: 10 },
  chipRow: { gap: 8, paddingBottom: 10 },
  chip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#f7f7fc",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  chipTextSelected: { color: "#ffffff" },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: "#fafafe",
    paddingHorizontal: 13,
    paddingVertical: 11,
    color: colors.text,
    fontSize: 14,
  },
  multilineInput: { minHeight: 72, textAlignVertical: "top" },
  encourageText: { color: colors.muted, fontSize: 11, marginTop: 6 },
  pillGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  durationPill: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#f7f7fc",
    paddingHorizontal: 16,
    paddingVertical: 10,
    minWidth: 64,
    alignItems: "center",
  },
  durationPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  durationText: { color: colors.text, fontSize: 13, fontWeight: "800" },
  durationTextActive: { color: "#ffffff" },
  customRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  customInput: { flex: 1 },
  customUnit: { color: colors.muted, fontSize: 13, fontWeight: "700" },
  expectedBox: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#f3f1ff",
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },
  expectedLabel: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  expectedValue: { color: colors.primaryDark, fontSize: 13, fontWeight: "800", marginLeft: "auto", flexShrink: 1 },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    gap: 12,
  },
  toggleDivider: { borderBottomWidth: 1, borderBottomColor: "#f0f0f7" },
  toggleCopy: { flex: 1 },
  toggleTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
  toggleSub: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 2 },
  guideLinkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f7",
  },
  guideLinkText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  errorText: {
    color: colors.danger,
    backgroundColor: "#fff1f3",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    fontSize: 12,
    fontWeight: "600",
  },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 },
  resetButton: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  resetButtonText: { color: colors.muted, fontSize: 14, fontWeight: "700" },
  disabledButton: { opacity: 0.45 },
  startButton: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
    borderRadius: 14,
    backgroundColor: colors.primary,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  startButtonText: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 12, 36, 0.65)",
    justifyContent: "center",
    padding: 22,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { color: colors.text, fontSize: 17, fontWeight: "800", marginBottom: 10 },
  modalHeading: { color: colors.primaryDark, fontSize: 13, fontWeight: "800", marginTop: 8, marginBottom: 4 },
  modalBody: { color: colors.text, fontSize: 13, lineHeight: 20 },
  modalNote: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    backgroundColor: "#f5f4ff",
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  },
  modalActions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 16 },
  modalCancel: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: "#f2f3f8",
  },
  modalCancelText: { color: colors.text, fontSize: 13, fontWeight: "700" },
  modalConfirm: {
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 11,
    backgroundColor: colors.primary,
  },
  modalConfirmFull: {
    borderRadius: 12,
    paddingVertical: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    marginTop: 16,
  },
  modalConfirmText: { color: "#ffffff", fontSize: 13, fontWeight: "800" },
});
