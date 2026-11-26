import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import FocusCircularTimer from "../components/FocusCircularTimer";
import useResponsive from "../hooks/useResponsive";
import useFocusTimer, { formatClockTime, formatCountdown } from "../hooks/useFocusTimer";

const MOTIVATIONAL_QUOTES = [
  "Deep work turns small hours into big breakthroughs.",
  "Stay with the problem a little longer — clarity is close.",
  "One distraction-free block beats three hours of multitasking.",
  "Every focused minute compounds toward your goals.",
];

export default function FocusSessionScreen() {
  const router = useRouter();
  const { horizontalPadding, isWide, modalMaxWidth, scale } = useResponsive();
  const focusContentLimit = isWide ? { maxWidth: 560, width: "100%", alignSelf: "center" } : null;
  const {
    hydrated,
    activeSession,
    remainingMs,
    progress,
    isRunning,
    isPaused,
    isBreak,
    isCompleted,
    pauseSession,
    resumeSession,
    finishSessionEarly,
    completeSessionNow,
    startBreak,
    clearSession,
  } = useFocusTimer();

  const [exitDialogVisible, setExitDialogVisible] = useState(false);
  const celebrateScale = useRef(new Animated.Value(0.85)).current;

  const quote = useMemo(() => {
    const seed = activeSession?.startTimestamp || 0;
    return MOTIVATIONAL_QUOTES[seed % MOTIVATIONAL_QUOTES.length];
  }, [activeSession?.startTimestamp]);

  // Redirect back to setup if no session exists after hydration
  useEffect(() => {
    if (hydrated && !activeSession) {
      router.replace("/focus");
    }
  }, [activeSession, hydrated, router]);

  // Animate completion celebration
  useEffect(() => {
    if (isCompleted) {
      celebrateScale.setValue(0.85);
      Animated.spring(celebrateScale, {
        toValue: 1,
        friction: 5,
        tension: 60,
        useNativeDriver: true,
      }).start();
    }
  }, [celebrateScale, isCompleted]);

  // Intercept Android hardware back button during active/strict session
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!activeSession) return false;
      if (isCompleted) {
        clearSession().then(() => router.replace("/focus"));
        return true;
      }
      setExitDialogVisible(true);
      return true;
    });
    return () => sub.remove();
  }, [activeSession, clearSession, isCompleted, router]);

  if (!activeSession) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <Text style={styles.loadingText}>Preparing focus space...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const startClock = formatClockTime(
    isBreak ? activeSession.breakStartTimestamp : activeSession.startTimestamp,
  );
  const expectedEndClock = activeSession.expectedEndTimestamp
    ? formatClockTime(activeSession.expectedEndTimestamp)
    : isPaused
      ? "Paused"
      : "--:--";

  const progressPercent = Math.round(progress * 100);

  async function handleConfirmEndSession() {
    setExitDialogVisible(false);
    await finishSessionEarly();
    router.replace("/focus");
  }

  async function handleStartAnother() {
    await clearSession();
    router.replace("/focus");
  }

  async function handleTakeBreak() {
    await startBreak();
  }

  // Completion View (Focus or Break completed)
  if (isCompleted) {
    const focusedMins =
      activeSession.completedActualMinutes || activeSession.plannedMinutes || 25;
    const breakDone = activeSession.status === "break_completed";

    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={[styles.completeContainer, { paddingHorizontal: horizontalPadding }, focusContentLimit]}>
          <Animated.View style={[styles.completeBadge, { transform: [{ scale: celebrateScale }] }]}>
            <FontAwesome5
              name={breakDone ? "coffee" : "check"}
              size={34}
              color="#ffffff"
            />
          </Animated.View>

          <Text style={styles.completeKicker}>
            {breakDone ? "BREAK COMPLETE" : "SESSION COMPLETE"}
          </Text>
          <Text style={styles.completeTitle}>
            {breakDone ? "Recharged & Ready" : "Outstanding Focus!"}
          </Text>
          <Text style={styles.completeSubtitle}>
            {breakDone
              ? "Your break has ended. Ready for another distraction-free block?"
              : "Your focus session has been saved and your study analytics are updated."}
          </Text>

          <View style={styles.summaryCard}>
            <SummaryRow label="Subject" value={activeSession.subject || "General Study"} />
            {activeSession.task ? <SummaryRow label="Goal" value={activeSession.task} /> : null}
            <SummaryRow
              label={breakDone ? "Break Duration" : "Total Focused"}
              value={`${breakDone ? activeSession.breakMinutes : focusedMins} minutes`}
              isLast
            />
          </View>

          {!breakDone ? (
            <Pressable
              accessibilityRole="button"
              onPress={handleTakeBreak}
              style={styles.breakButton}
            >
              <FontAwesome5 name="mug-hot" size={15} color="#0b091a" />
              <Text style={styles.breakButtonText}>
                Take a {activeSession.breakMinutes || 5}-Min Break
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={handleStartAnother}
            style={styles.anotherButton}
          >
            <FontAwesome5 name="redo" size={14} color="#ffffff" />
            <Text style={styles.anotherButtonText}>Start Another Focus Session</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={async () => {
              await clearSession();
              router.replace("/focus-stats");
            }}
            style={styles.statsLinkButton}
          >
            <Text style={styles.statsLinkText}>View Focus Statistics</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Active Focus / Break View
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: horizontalPadding }, focusContentLimit]}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <View style={styles.modeBadge}>
            <View style={[styles.modeDot, isBreak && styles.breakDot]} />
            <Text style={styles.modeText}>
              {isBreak
                ? "BREAK TIMER"
                : activeSession.strictModeEnabled
                  ? "STRICT FOCUS LOCK"
                  : "DEEP FOCUS"}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => setExitDialogVisible(true)}
            style={styles.emergencyExitBtn}
          >
            <Text style={styles.emergencyExitText}>Emergency Exit</Text>
          </Pressable>
        </View>

        {/* Subject & Goal */}
        <View style={styles.headerBlock}>
          <Text style={styles.subjectText}>{activeSession.subject || "General Study"}</Text>
          <Text style={styles.taskText}>
            {activeSession.task || "Stay locked in on your study goal."}
          </Text>
        </View>

        {/* Main Circular Countdown */}
        <FocusCircularTimer
          timeText={formatCountdown(remainingMs)}
          progress={progress}
          statusLabel={isBreak ? (isPaused ? "BREAK PAUSED" : "RECHARGING") : isPaused ? "PAUSED" : "FOCUSING"}
          subLabel={`${progressPercent}% complete`}
          isBreak={isBreak}
          isRunning={isRunning}
        />

        {/* Time metadata */}
        <View style={styles.metaRow}>
          <View style={styles.metaBox}>
            <Text style={styles.metaLabel}>STARTED</Text>
            <Text style={styles.metaValue}>{startClock}</Text>
          </View>
          <View style={styles.metaBox}>
            <Text style={styles.metaLabel}>REMAINING</Text>
            <Text style={styles.metaValue}>{formatCountdown(remainingMs)}</Text>
          </View>
          <View style={styles.metaBox}>
            <Text style={styles.metaLabel}>EXPECTED END</Text>
            <Text style={styles.metaValue}>{expectedEndClock}</Text>
          </View>
        </View>

        {/* Motivational Quote */}
        <View style={styles.quoteBox}>
          <Text style={styles.quoteText}>“{quote}”</Text>
        </View>

        {/* Controls */}
        <View style={styles.controlsRow}>
          <Pressable
            accessibilityRole="button"
            onPress={isPaused ? resumeSession : pauseSession}
            style={styles.primaryControl}
          >
            <FontAwesome5 name={isPaused ? "play" : "pause"} size={15} color="#ffffff" />
            <Text style={styles.primaryControlText}>{isPaused ? "Resume" : "Pause"}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => (isBreak ? handleConfirmEndSession() : setExitDialogVisible(true))}
            style={styles.finishControl}
          >
            <FontAwesome5 name="flag-checkered" size={14} color="#e2ddf9" />
            <Text style={styles.finishControlText}>
              {isBreak ? "Skip Break" : "Finish Session"}
            </Text>
          </Pressable>
        </View>

        {!isBreak ? (
          <Pressable
            accessibilityRole="button"
            onPress={completeSessionNow}
            style={styles.markDoneEarlyLink}
          >
            <Text style={styles.markDoneEarlyText}>
              Finished goal early? Mark session completed
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>

      {/* Exit Confirmation Dialog */}
      <Modal
        transparent
        visible={exitDialogVisible}
        animationType="fade"
        onRequestClose={() => setExitDialogVisible(false)}
      >
        <View style={[styles.dialogBackdrop, isWide && { alignItems: "center" }]}>
          <View style={[styles.dialogCard, isWide && { maxWidth: modalMaxWidth, width: "100%" }]}>
            <Text style={styles.dialogTitle}>End Focus Session?</Text>
            <Text style={styles.dialogMessage}>
              You are currently in a focus session. Are you sure you want to end it?
            </Text>
            <Text style={styles.dialogHint}>
              Your actual focused time so far will be saved as an interrupted session.
            </Text>
            <View style={styles.dialogActions}>
              <Pressable
                onPress={() => setExitDialogVisible(false)}
                style={styles.continueButton}
              >
                <Text style={styles.continueButtonText}>Continue Focusing</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmEndSession}
                style={styles.endButton}
              >
                <Text style={styles.endButtonText}>End Session</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function SummaryRow({ label, value, isLast }) {
  return (
    <View style={[styles.summaryRow, !isLast && styles.summaryDivider]}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#0c0a1d" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { color: "#c4b5fd", fontSize: 14, fontWeight: "600" },
  container: { flexGrow: 1, padding: 22, justifyContent: "space-between" },
  topBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  modeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(139, 123, 255, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(196, 181, 253, 0.25)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  modeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#8b7bff" },
  breakDot: { backgroundColor: "#34d399" },
  modeText: { color: "#dcd6ff", fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  emergencyExitBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(248, 113, 113, 0.35)",
    backgroundColor: "rgba(248, 113, 113, 0.1)",
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  emergencyExitText: { color: "#fca5a5", fontSize: 11, fontWeight: "700" },
  headerBlock: { alignItems: "center", marginTop: 18, paddingHorizontal: 10 },
  subjectText: { color: "#ffffff", fontSize: 22, fontWeight: "800", textAlign: "center" },
  taskText: {
    color: "#b4afd6",
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 6,
  },
  metaRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  metaBox: {
    flex: 1,
    backgroundColor: "#171333",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(167, 139, 250, 0.18)",
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  metaLabel: { color: "#8e88b8", fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  metaValue: { color: "#ffffff", fontSize: 13, fontWeight: "800", marginTop: 4 },
  quoteBox: {
    backgroundColor: "rgba(139, 123, 255, 0.09)",
    borderRadius: 14,
    padding: 14,
    marginTop: 14,
  },
  quoteText: {
    color: "#c4b5fd",
    fontSize: 12,
    lineHeight: 18,
    fontStyle: "italic",
    textAlign: "center",
  },
  controlsRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 18 },
  primaryControl: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#7c6af2",
    borderRadius: 16,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryControlText: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
  finishControl: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#1d183d",
    borderWidth: 1,
    borderColor: "rgba(196, 181, 253, 0.28)",
    borderRadius: 16,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  finishControlText: { color: "#e2ddf9", fontSize: 14, fontWeight: "700" },
  markDoneEarlyLink: { alignItems: "center", paddingVertical: 14 },
  markDoneEarlyText: { color: "#9c96c7", fontSize: 12, fontWeight: "600" },

  // Completion screen
  completeContainer: {
    flexGrow: 1,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  completeBadge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#7c6af2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  completeKicker: { color: "#c4b5fd", fontSize: 11, fontWeight: "800", letterSpacing: 1.8 },
  completeTitle: { color: "#ffffff", fontSize: 28, fontWeight: "800", marginTop: 8, textAlign: "center" },
  completeSubtitle: {
    color: "#b4afd6",
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 22,
  },
  summaryCard: {
    width: "100%",
    backgroundColor: "#171333",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(167, 139, 250, 0.22)",
    paddingHorizontal: 16,
    marginBottom: 22,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    gap: 12,
  },
  summaryDivider: { borderBottomWidth: 1, borderBottomColor: "rgba(167, 139, 250, 0.12)" },
  summaryLabel: { color: "#8e88b8", fontSize: 12, fontWeight: "700" },
  summaryValue: { color: "#ffffff", fontSize: 13, fontWeight: "800", flexShrink: 1, textAlign: "right" },
  breakButton: {
    width: "100%",
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#6ee7b7",
    borderRadius: 16,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  breakButtonText: { color: "#0b091a", fontSize: 15, fontWeight: "800" },
  anotherButton: {
    width: "100%",
    flexDirection: "row",
    gap: 8,
    backgroundColor: "#7c6af2",
    borderRadius: 16,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  anotherButtonText: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
  statsLinkButton: { paddingVertical: 16 },
  statsLinkText: { color: "#c4b5fd", fontSize: 13, fontWeight: "700" },

  // Exit confirmation modal
  dialogBackdrop: {
    flex: 1,
    backgroundColor: "rgba(6, 5, 16, 0.78)",
    justifyContent: "center",
    padding: 22,
  },
  dialogCard: {
    backgroundColor: "#191538",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(196, 181, 253, 0.25)",
    padding: 20,
  },
  dialogTitle: { color: "#ffffff", fontSize: 18, fontWeight: "800", marginBottom: 8 },
  dialogMessage: { color: "#dcd6ff", fontSize: 14, lineHeight: 21 },
  dialogHint: { color: "#9c96c7", fontSize: 12, lineHeight: 18, marginTop: 8 },
  dialogActions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 18 },
  continueButton: {
    flex: 1,
    backgroundColor: "#7c6af2",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  continueButtonText: { color: "#ffffff", fontSize: 13, fontWeight: "800" },
  endButton: {
    flex: 1,
    backgroundColor: "rgba(248, 113, 113, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(248, 113, 113, 0.4)",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  endButtonText: { color: "#fca5a5", fontSize: 13, fontWeight: "800" },
});
