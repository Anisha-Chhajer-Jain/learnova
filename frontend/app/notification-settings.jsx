import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useNotifications } from "../context/NotificationContext";
import useResponsive from "../hooks/useResponsive";
import { requestStudyNotificationPermission } from "../services/studyNotifications";
import ScreenHeader from "../components/ScreenHeader";
import colors from "../constants/theme";

const ASSIGNMENT_TIMINGS = [
  { key: "24h", label: "24h before" },
  { key: "3h", label: "3h before" },
  { key: "30m", label: "30m before" },
];

const EXAM_TIMINGS = [
  { key: "7d", label: "7 days" },
  { key: "3d", label: "3 days" },
  { key: "1d", label: "1 day" },
  { key: "1h", label: "1 hour" },
];

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const { horizontalPadding, centeredContainer } = useResponsive();
  const { preferences, updatePreferences } = useNotifications();
  const [draft, setDraft] = useState(preferences);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  function toggleTiming(field, key) {
    setDraft((prev) => {
      const current = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = current.includes(key);
      const next = exists ? current.filter((k) => k !== key) : [...current, key];
      return { ...prev, [field]: next };
    });
  }

  async function handleSave() {
    setSaving(true);
    setStatusMessage("");
    try {
      await requestStudyNotificationPermission(draft);
      await updatePreferences(draft);
      setStatusMessage("Notification preferences saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
        <ScreenHeader
          eyebrow="Preferences"
          title="Notification Settings"
          description="Customize assignment, exam, and preparation reminders."
          action={
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Text style={styles.backBtnText}>Back</Text>
            </Pressable>
          }
        />

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Reminder Categories</Text>
          <SettingToggle
            title="Assignment Deadlines"
            subtitle="Remind me before assignment due dates and when new ones are added."
            value={draft.assignmentReminders}
            onValueChange={(v) => setDraft({ ...draft, assignmentReminders: v })}
          />
          <SettingToggle
            title="Exam Schedule Reminders"
            subtitle="Remind me ahead of scheduled exams with date, time, and room."
            value={draft.examReminders}
            onValueChange={(v) => setDraft({ ...draft, examReminders: v })}
          />
          <SettingToggle
            title="Exam Preparation Goals"
            subtitle="Daily revision nudges for upcoming exams."
            value={draft.examPrepReminders}
            onValueChange={(v) => setDraft({ ...draft, examPrepReminders: v })}
          />
          <SettingToggle
            title="Overdue Alerts"
            subtitle="Notify once per day if an assignment is past its deadline."
            value={draft.overdueNotifications}
            onValueChange={(v) => setDraft({ ...draft, overdueNotifications: v })}
            isLast
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Assignment Reminder Timings</Text>
          <View style={styles.chipRow}>
            {ASSIGNMENT_TIMINGS.map((item) => {
              const active = (draft.assignmentTimings || []).includes(item.key);
              return (
                <Pressable
                  key={item.key}
                  onPress={() => toggleTiming("assignmentTimings", item.key)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Exam Reminder Timings</Text>
          <View style={styles.chipRow}>
            {EXAM_TIMINGS.map((item) => {
              const active = (draft.examTimings || []).includes(item.key);
              return (
                <Pressable
                  key={item.key}
                  onPress={() => toggleTiming("examTimings", item.key)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Sound, Vibration & Daily Time</Text>
          <SettingToggle
            title="Notification Sound"
            subtitle="Play default alert tone when reminders arrive."
            value={draft.soundEnabled}
            onValueChange={(v) => setDraft({ ...draft, soundEnabled: v })}
          />
          <SettingToggle
            title="Vibration"
            subtitle="Vibrate on notification delivery."
            value={draft.vibrationEnabled}
            onValueChange={(v) => setDraft({ ...draft, vibrationEnabled: v })}
          />
          <View style={styles.timeRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>Preferred Daily Prep Time</Text>
              <Text style={styles.toggleSub}>24-hour format (e.g. 09:00 or 18:30)</Text>
            </View>
            <TextInput
              value={draft.preferredTime}
              onChangeText={(v) => setDraft({ ...draft, preferredTime: v })}
              placeholder="09:00"
              style={styles.timeInput}
              maxLength={5}
            />
          </View>
        </View>

        {statusMessage ? <Text style={styles.statusText}>{statusMessage}</Text> : null}

        <Pressable onPress={handleSave} disabled={saving} style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save Preferences"}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingToggle({ title, subtitle, value, onValueChange, isLast }) {
  return (
    <View style={[styles.toggleRow, !isLast && styles.divider]}>
      <View style={styles.toggleCopy}>
        <Text style={styles.toggleTitle}>{title}</Text>
        <Text style={styles.toggleSub}>{subtitle}</Text>
      </View>
      <Switch
        value={Boolean(value)}
        onValueChange={onValueChange}
        trackColor={{ false: "#d4d6e4", true: colors.primary }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 20, paddingBottom: 36 },
  backBtn: {
    backgroundColor: "#eeedff",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  backBtnText: { color: colors.primaryDark, fontSize: 12, fontWeight: "800" },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 14,
  },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "800", marginBottom: 10 },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    gap: 12,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: "#f0f0f7" },
  toggleCopy: { flex: 1 },
  toggleTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
  toggleSub: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 2 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#f7f7fc",
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 12, fontWeight: "700" },
  chipTextActive: { color: "#ffffff" },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 12,
    gap: 12,
  },
  timeInput: {
    width: 84,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    textAlign: "center",
    color: colors.text,
    fontWeight: "700",
    backgroundColor: "#fafafe",
  },
  statusText: {
    color: colors.success,
    backgroundColor: "#e8f7f1",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    fontSize: 12,
    fontWeight: "700",
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
});
