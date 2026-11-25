import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import RecordFormModal from "../../components/RecordFormModal";
import AppDialog from "../../components/AppDialog";
import colors from "../../theme/colors";
import { formatDateLabel, getTodayValue } from "../../utils/dates";
import {
  cancelAllStudyReminders,
  cancelStudyReminder,
  getSavedReminders,
  requestNotificationPermission,
  scheduleStudyReminder,
} from "./notificationService";

const emptyReminder = {
  title: "Study session",
  body: "Time to focus on your study plan.",
  date: getTodayValue(),
  time: "16:00",
  screen: "Planner",
};

export default function NotificationsScreen() {
  const [reminders, setReminders] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);

  const reload = useCallback(async () => {
    try {
      setReminders(await getSavedReminders());
      setError("");
    } catch (loadError) {
      setError(loadError.message || "Could not load reminders.");
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  async function saveReminder(values) {
    setSaving(true);
    setError("");
    try {
      const permission = await requestNotificationPermission();
      if (!permission.granted) {
        setError(permission.canAskAgain
          ? "Allow notifications to schedule study reminders."
          : "Notifications are blocked. Enable them in device settings to use reminders.");
        setFormOpen(false);
        return;
      }

      const [year, month, day] = values.date.split("-").map(Number);
      const [hours, minutes] = values.time.split(":").map(Number);
      const date = new Date(year, month - 1, day, hours, minutes);
      await scheduleStudyReminder({
        title: values.title.trim(),
        body: values.body.trim(),
        date,
        screen: values.screen,
      });
      setFormOpen(false);
      await reload();
    } catch (scheduleError) {
      setError(scheduleError.message || "Could not schedule this reminder.");
    } finally {
      setSaving(false);
    }
  }

  function removeReminder(reminder) {
    setDialog({
      title: "Cancel this reminder?",
      message: reminder.title,
      confirmLabel: "Cancel reminder",
      onConfirm: async () => {
        setDialog(null);
        try {
          await cancelStudyReminder(reminder.identifier);
          await reload();
        } catch (cancelError) {
          setError(cancelError.message || "Could not cancel this reminder.");
        }
      },
    });
  }

  function removeAll() {
    setDialog({
      title: "Cancel all reminders?",
      message: "Every scheduled UniFlow study reminder will be removed.",
      confirmLabel: "Cancel all",
      onConfirm: async () => {
        setDialog(null);
        try {
          await cancelAllStudyReminders();
          await reload();
        } catch (cancelError) {
          setError(cancelError.message || "Could not cancel reminders.");
        }
      },
    });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Study reminders</Text>
        <Text style={styles.description}>Schedule private, on-device reminders for study sessions and assignment deadlines.</Text>
        <Pressable accessibilityRole="button" onPress={() => { setError(""); setFormOpen(true); }} style={styles.primary}>
          <Text style={styles.primaryText}>+ Schedule a reminder</Text>
        </Pressable>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Upcoming</Text>
          {reminders.length ? (
            <Pressable accessibilityRole="button" onPress={removeAll}>
              <Text style={styles.cancelAll}>Cancel all</Text>
            </Pressable>
          ) : null}
        </View>
        {reminders.length ? (
          <FlatList
            data={reminders}
            keyExtractor={(item) => item.identifier}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <View style={styles.reminder}>
                <View style={styles.reminderCopy}>
                  <Text style={styles.reminderTitle}>{item.title}</Text>
                  <Text style={styles.reminderBody}>{item.body}</Text>
                  <Text style={styles.reminderDate}>{formatDateLabel(item.date)} · {new Date(item.date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Cancel ${item.title} reminder`} onPress={() => removeReminder(item)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </View>
            )}
          />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No upcoming reminders</Text>
            <Text style={styles.description}>Schedule a local reminder. Push notification services are not used.</Text>
          </View>
        )}
      </View>

      {formOpen ? (
        <RecordFormModal
          title="Schedule a study reminder"
          initialValues={{ ...emptyReminder, date: getTodayValue() }}
          fields={[
            { key: "title", label: "Reminder title", maxLength: 100 },
            { key: "body", label: "Message", multiline: true, maxLength: 240 },
            { key: "date", label: "Date", type: "date" },
            { key: "time", label: "Time", type: "time" },
            { key: "screen", label: "Open when tapped", type: "choice", options: ["Planner", "Tasks"] },
          ]}
          onClose={() => setFormOpen(false)}
          onSave={saveReminder}
          saving={saving}
          error={error}
        />
      ) : null}
      <AppDialog
        visible={Boolean(dialog)}
        title={dialog?.title}
        message={dialog?.message}
        confirmLabel={dialog?.confirmLabel}
        onCancel={() => setDialog(null)}
        onConfirm={dialog?.onConfirm}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: 20 },
  title: { color: colors.text, fontSize: 23, fontWeight: "800" },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 16 },
  primary: { minHeight: 48, borderRadius: 13, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 11, padding: 11, marginTop: 12, fontSize: 12, lineHeight: 18 },
  listHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 24, marginBottom: 10 },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  cancelAll: { color: colors.danger, fontSize: 11, fontWeight: "700" },
  list: { paddingBottom: 24, gap: 8 },
  reminder: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 15, backgroundColor: colors.surface, padding: 14 },
  reminderCopy: { flex: 1 },
  reminderTitle: { color: colors.text, fontSize: 13, fontWeight: "800" },
  reminderBody: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
  reminderDate: { color: colors.primary, fontSize: 10, fontWeight: "700", marginTop: 6 },
  cancelText: { color: colors.danger, fontSize: 11, fontWeight: "700" },
  empty: { borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, borderRadius: 14, padding: 18 },
  emptyTitle: { color: colors.text, fontSize: 13, fontWeight: "700", textAlign: "center" },
});
