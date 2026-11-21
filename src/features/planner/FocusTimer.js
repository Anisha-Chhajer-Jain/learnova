import { useEffect, useState } from "react";
import {
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import colors from "../../theme/colors";

const DEFAULT_MINUTES = 25;

function makeTimer(minutes = DEFAULT_MINUTES) {
  return {
    durationMinutes: minutes,
    remainingSeconds: minutes * 60,
    endAt: null,
    isRunning: false,
  };
}

function secondsLeft(endAt) {
  return Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

export default function FocusTimer({ userId, sessions, onSaveMinutes }) {
  const storageKey = `uniflow_focus_timer_${userId || "student"}`;
  const [timer, setTimer] = useState(() => makeTimer());
  const [ready, setReady] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(String(DEFAULT_MINUTES));
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).then((value) => {
      if (!active) return;
      if (value) {
        const saved = JSON.parse(value);
        const durationMinutes = Number(saved.durationMinutes);
        const endAt = saved.isRunning ? Number(saved.endAt) : null;
        const remainingSeconds = endAt ? secondsLeft(endAt) : Number(saved.remainingSeconds);
        const restored = {
          durationMinutes: Number.isInteger(durationMinutes) && durationMinutes >= 1 && durationMinutes <= 180
            ? durationMinutes
            : DEFAULT_MINUTES,
          remainingSeconds: Number.isFinite(remainingSeconds) ? Math.max(0, remainingSeconds) : DEFAULT_MINUTES * 60,
          endAt: remainingSeconds > 0 ? endAt : null,
          isRunning: Boolean(endAt && remainingSeconds > 0),
        };
        setTimer(restored);
        setCustomMinutes(String(restored.durationMinutes));
        if (endAt && remainingSeconds === 0) setMessage("Your focus session finished while you were away.");
      }
      setReady(true);
    }).catch((error) => {
      if (active) {
        setMessage(error.message || "Could not restore the saved focus timer.");
        setReady(true);
      }
    });
    return () => { active = false; };
  }, [storageKey]);

  useEffect(() => {
    if (!timer.isRunning || !timer.endAt) return undefined;
    const updateTime = () => {
      const remainingSeconds = secondsLeft(timer.endAt);
      setTimer((current) => ({
        ...current,
        remainingSeconds,
        isRunning: remainingSeconds > 0,
        endAt: remainingSeconds > 0 ? current.endAt : null,
      }));
      if (remainingSeconds === 0) {
        setMessage("Focus session complete. Take a short break or save your study time.");
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
      }
    };
    const interval = setInterval(updateTime, 1000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") updateTime();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [timer.isRunning, timer.endAt]);

  async function saveTimer(nextTimer) {
    setTimer(nextTimer);
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(nextTimer));
    } catch (error) {
      setMessage(error.message || "Could not save your focus timer.");
    }
  }

  async function startOrResume() {
    setMessage("");
    const endAt = Date.now() + timer.remainingSeconds * 1000;
    await saveTimer({ ...timer, isRunning: true, endAt });
  }

  async function pause() {
    const remainingSeconds = secondsLeft(timer.endAt);
    await saveTimer({
      ...timer,
      remainingSeconds,
      isRunning: false,
      endAt: null,
    });
  }

  async function reset() {
    setMessage("");
    await saveTimer(makeTimer(timer.durationMinutes));
  }

  async function setCustomDuration() {
    const minutes = Number(customMinutes);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
      setMessage("Choose a timer between 1 and 180 minutes.");
      return;
    }
    setMessage("");
    await saveTimer(makeTimer(minutes));
  }

  async function saveStudyTime() {
    const session = sessions.find((item) => item._id === selectedSessionId);
    if (!session) {
      setMessage("Choose a study session to save this focus time.");
      return;
    }
    const elapsedMinutes = Math.ceil((timer.durationMinutes * 60 - timer.remainingSeconds) / 60);
    if (elapsedMinutes < 1) {
      setMessage("Complete at least one minute before saving your focus time.");
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      await onSaveMinutes(session._id, elapsedMinutes);
      await saveTimer(makeTimer(timer.durationMinutes));
      setMessage(`${elapsedMinutes} study minutes saved to ${session.subject}.`);
    } catch (error) {
      setMessage(error.message || "Could not save your study time.");
    } finally {
      setSaving(false);
    }
  }

  const elapsedSeconds = timer.durationMinutes * 60 - timer.remainingSeconds;
  const canSave = !timer.isRunning && elapsedSeconds >= 60;

  return (
    <View style={styles.card}>
      <View style={styles.headingRow}>
        <View>
          <Text style={styles.title}>Focus timer</Text>
          <Text style={styles.subtitle}>A short, focused study session</Text>
        </View>
        <Text style={styles.clock}>{formatTime(timer.remainingSeconds)}</Text>
      </View>
      <View style={styles.durationRow}>
        <TextInput
          accessibilityLabel="Focus duration in minutes"
          value={customMinutes}
          onChangeText={setCustomMinutes}
          keyboardType="number-pad"
          editable={ready && !timer.isRunning}
          style={styles.durationInput}
        />
        <Text style={styles.minuteLabel}>minutes</Text>
        <Pressable accessibilityRole="button" disabled={!ready || timer.isRunning} onPress={setCustomDuration} style={styles.smallButton}>
          <Text style={styles.smallButtonText}>Set time</Text>
        </Pressable>
      </View>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" disabled={!ready} onPress={timer.isRunning ? pause : startOrResume} style={styles.primaryButton}>
          <Text style={styles.primaryText}>{timer.isRunning ? "Pause" : timer.remainingSeconds < timer.durationMinutes * 60 ? "Resume" : "Start focus"}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={!ready} onPress={reset} style={styles.secondaryButton}>
          <Text style={styles.secondaryText}>Reset</Text>
        </Pressable>
      </View>
      {canSave && ready ? (
        <>
          <Text style={styles.label}>Save time to a study session</Text>
          <View style={styles.sessionChoices}>
            {sessions.slice(0, 4).map((session) => (
              <Pressable
                key={session._id}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedSessionId === session._id }}
                onPress={() => setSelectedSessionId(session._id)}
                style={[styles.sessionChip, selectedSessionId === session._id && styles.selectedChip]}
              >
                <Text style={[styles.sessionText, selectedSessionId === session._id && styles.selectedText]}>
                  {session.subject}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable accessibilityRole="button" disabled={!ready || saving} onPress={saveStudyTime} style={styles.saveButton}>
            <Text style={styles.saveText}>{saving ? "Saving..." : "Save study time"}</Text>
          </Pressable>
        </>
      ) : null}
      {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
      {!ready ? <Text style={styles.subtitle}>Restoring timer...</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.surface, padding: 15, marginBottom: 14 },
  headingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { color: colors.text, fontSize: 14, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 10, marginTop: 4 },
  clock: { color: colors.primary, fontSize: 26, fontWeight: "800", fontVariant: ["tabular-nums"] },
  durationRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 },
  durationInput: { width: 58, height: 38, borderWidth: 1, borderColor: colors.border, borderRadius: 10, backgroundColor: "#fff", color: colors.text, textAlign: "center", fontSize: 13 },
  minuteLabel: { color: colors.muted, fontSize: 11, flex: 1 },
  smallButton: { backgroundColor: "#eeedff", borderRadius: 9, paddingVertical: 9, paddingHorizontal: 12 },
  smallButtonText: { color: colors.primary, fontSize: 10, fontWeight: "800" },
  actions: { flexDirection: "row", gap: 8, marginTop: 10 },
  primaryButton: { flex: 1, minHeight: 40, borderRadius: 10, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  secondaryButton: { minWidth: 74, minHeight: 40, borderWidth: 1, borderColor: colors.border, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  secondaryText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  label: { color: colors.text, fontSize: 11, fontWeight: "700", marginTop: 13, marginBottom: 7 },
  sessionChoices: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  sessionChip: { borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingVertical: 7, paddingHorizontal: 10 },
  selectedChip: { borderColor: colors.primary, backgroundColor: "#eeedff" },
  sessionText: { color: colors.muted, fontSize: 10 },
  selectedText: { color: colors.primary, fontWeight: "700" },
  saveButton: { minHeight: 38, backgroundColor: "#eaf7f2", borderRadius: 10, alignItems: "center", justifyContent: "center", marginTop: 9 },
  saveText: { color: colors.success, fontSize: 11, fontWeight: "800" },
  message: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 8 },
});
