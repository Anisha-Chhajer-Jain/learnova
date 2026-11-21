import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import useRemoteList from "../hooks/useRemoteList";
import { getApiErrorMessage } from "../services/api";
import { formatDateLabel, getDateValue, getTodayValue } from "../utils/dates";
import ActionButton from "../components/ActionButton";
import { EmptyState, ErrorPanel, LoadingState } from "../components/FeedbackPanel";
import RecordFormModal from "../components/RecordFormModal";
import ScreenHeader from "../components/ScreenHeader";
import colors from "../theme/colors";

const emptySession = {
  subject: "",
  date: getTodayValue(),
  startTime: "16:00",
  endTime: "17:00",
  notes: "",
};

export default function PlannerScreen() {
  const { user } = useAuth();
  const {
    items: sessions,
    loading,
    error,
    reload,
    save,
    remove,
  } = useRemoteList("/study-plans", "studyPlans", user?.id || user?._id);
  const [range, setRange] = useState("Week");
  const [sessionForm, setSessionForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const today = getTodayValue();
  const [weekStart, weekEnd] = getWeekRange(today);
  const visibleSessions = useMemo(() => sessions
    .filter((session) => {
      const date = getDateValue(session.date);
      if (range === "Today") return date === today;
      if (range === "Week") {
        return date >= weekStart && date <= weekEnd;
      }
      return true;
    })
    .sort((a, b) => {
      const dayOrder = getDateValue(a.date).localeCompare(getDateValue(b.date));
      return dayOrder || String(a.startTime).localeCompare(String(b.startTime));
    }), [sessions, range, today, weekStart, weekEnd]);

  function openForm(session) {
    setFormError("");
    setEditingId(session?._id ?? null);
    setSessionForm(session ? {
      subject: session.subject,
      date: getDateValue(session.date),
      startTime: session.startTime,
      endTime: session.endTime,
      notes: session.notes || "",
    } : { ...emptySession, date: getTodayValue() });
  }

  async function saveSession(values) {
    setFormError("");
    if (!values.subject.trim()) {
      setFormError("Add a subject for this study session.");
      return;
    }
    if (!values.date || !values.startTime || !values.endTime) {
      setFormError("Choose a date, start time, and end time.");
      return;
    }
    if (values.endTime <= values.startTime) {
      setFormError("End time must be later than start time.");
      return;
    }

    setSaving(true);
    try {
      await save({ ...values, subject: values.subject.trim() }, editingId);
      setSessionForm(null);
      setEditingId(null);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError, "Could not save this study session."));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(session) {
    Alert.alert("Delete study session?", `${session.subject} on ${formatDateLabel(session.date)} will be removed.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await remove(session._id);
          } catch (requestError) {
            Alert.alert("Could not delete session", getApiErrorMessage(requestError));
          }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScreenHeader
          eyebrow="Make time for learning"
          title="Study Planner"
          description="Build a realistic routine and protect your focus time."
          action={<View style={styles.addButton}><ActionButton title="+ Plan" onPress={() => openForm()} /></View>}
        />
        <View style={styles.weekCard}>
          <Text style={styles.weekNumber}>{visibleSessions.length}</Text>
          <Text style={styles.weekLabel}>{range.toLowerCase()} study sessions</Text>
          <Text style={styles.weekHint}>Stay consistent, one session at a time.</Text>
        </View>
        <View style={styles.filters}>
          {["Today", "Week", "All"].map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: range === item }}
              onPress={() => setRange(item)}
              style={[styles.chip, range === item && styles.activeChip]}
            >
              <Text style={[styles.chipText, range === item && styles.activeChipText]}>{item}</Text>
            </Pressable>
          ))}
        </View>
        <ErrorPanel message={error} onRetry={reload} />

        {loading && sessions.length === 0 ? (
          <LoadingState label="Loading your study plan..." />
        ) : visibleSessions.length === 0 ? (
          <EmptyState
            title="No sessions planned"
            description={range === "Today" ? "Nothing planned for today. Add a session or check the week view." : "Plan your first focused study session."}
          />
        ) : (
          <FlatList
            data={visibleSessions}
            keyExtractor={(session) => session._id}
            contentContainerStyle={styles.list}
            refreshing={loading}
            onRefresh={reload}
            renderItem={({ item }) => (
              <SessionCard
                session={item}
                onEdit={() => openForm(item)}
                onDelete={() => confirmDelete(item)}
              />
            )}
          />
        )}
      </View>

      {sessionForm ? (
        <RecordFormModal
          key={editingId || "new-session"}
          title={editingId ? "Edit study session" : "Plan a study session"}
          initialValues={sessionForm}
          fields={[
            { key: "subject", label: "Subject", placeholder: "e.g. Mathematics", maxLength: 100 },
            { key: "date", label: "Study date", type: "date" },
            { key: "startTime", label: "Start time", type: "time" },
            { key: "endTime", label: "End time", type: "time" },
            { key: "notes", label: "Session notes", placeholder: "Topics or goals for this session", multiline: true, maxLength: 1000 },
          ]}
          onClose={() => setSessionForm(null)}
          onSave={saveSession}
          saving={saving}
          error={formError}
        />
      ) : null}
    </SafeAreaView>
  );
}

function SessionCard({ session, onEdit, onDelete }) {
  return (
    <View style={styles.card}>
      <View style={styles.dateBadge}>
        <Text style={styles.dateMonth}>{formatDateLabel(session.date).split(" ")[0]}</Text>
        <Text style={styles.dateDay}>{getDateValue(session.date).slice(-2)}</Text>
      </View>
      <View style={styles.sessionBody}>
        <Text style={styles.subject}>{session.subject}</Text>
        <Text style={styles.time}>{session.startTime} – {session.endTime}</Text>
        {session.notes ? <Text style={styles.notes} numberOfLines={2}>{session.notes}</Text> : null}
      </View>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${session.subject} session`} onPress={onEdit} hitSlop={8}>
          <Text style={styles.editText}>Edit</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${session.subject} session`} onPress={onDelete} hitSlop={8}>
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

function addDays(dateValue, days) {
  const [year, month, day] = dateValue.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function getWeekRange(today) {
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const daysSinceMonday = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - daysSinceMonday);
  const start = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
  return [start, addDays(start, 6)];
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  addButton: { width: 82 },
  weekCard: { backgroundColor: "#eeedff", borderRadius: 18, padding: 18, marginBottom: 18 },
  weekNumber: { color: colors.primaryDark, fontSize: 28, fontWeight: "800" },
  weekLabel: { color: colors.text, fontSize: 14, fontWeight: "700", marginTop: 3 },
  weekHint: { color: colors.muted, fontSize: 12, marginTop: 6 },
  filters: { flexDirection: "row", gap: 8, marginBottom: 16 },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 99, backgroundColor: colors.surface, paddingVertical: 8, paddingHorizontal: 16 },
  activeChip: { borderColor: colors.primary, backgroundColor: "#eeedff" },
  chipText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  activeChipText: { color: colors.primaryDark },
  list: { paddingBottom: 28, gap: 11 },
  card: { flexDirection: "row", alignItems: "flex-start", gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 17, backgroundColor: colors.surface, padding: 14 },
  dateBadge: { width: 48, minHeight: 52, borderRadius: 13, backgroundColor: "#f0efff", alignItems: "center", justifyContent: "center" },
  dateMonth: { color: colors.primary, fontSize: 10, fontWeight: "700", textTransform: "uppercase" },
  dateDay: { color: colors.primaryDark, fontSize: 18, fontWeight: "800", marginTop: 1 },
  sessionBody: { flex: 1, paddingTop: 2 },
  subject: { color: colors.text, fontSize: 14, fontWeight: "700" },
  time: { color: colors.primary, fontSize: 12, fontWeight: "600", marginTop: 5 },
  notes: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 5 },
  actions: { gap: 10, alignItems: "flex-end", paddingTop: 3 },
  editText: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  deleteText: { color: colors.danger, fontSize: 11, fontWeight: "600" },
});
