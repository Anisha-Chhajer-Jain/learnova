import { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import useRemoteList from "../hooks/useRemoteList";
import { getApiErrorMessage } from "../services/api";
import { formatDateLabel, getDateValue, getTodayValue } from "../utils/dates";
import ActionButton from "../components/ActionButton";
import AppDialog from "../components/AppDialog";
import { EmptyState, ErrorPanel, LoadingState } from "../components/FeedbackPanel";
import RecordFormModal from "../components/RecordFormModal";
import ScreenHeader from "../components/ScreenHeader";
import colors from "../theme/colors";

const STATUSES = ["pending", "in_progress", "completed"];
const PRIORITIES = ["Low", "Medium", "High"];
const FILTERS = ["All", "Open", "Completed"];

const emptyTask = {
  title: "",
  description: "",
  priority: "Medium",
  dueDate: getTodayValue(),
  status: "pending",
};

export default function TasksScreen() {
  const { user } = useAuth();
  const {
    items: tasks,
    loading,
    error,
    reload,
    save,
    remove,
    update,
  } = useRemoteList("/tasks", "tasks", user?.id || user?._id);
  const [filter, setFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [taskForm, setTaskForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [dialog, setDialog] = useState(null);

  const today = getTodayValue();
  const visibleTasks = useMemo(() => tasks
    .filter((task) => {
      if (filter === "Open" && task.status === "completed") return false;
      if (filter === "Completed" && task.status !== "completed") return false;
      if (priorityFilter !== "All" && task.priority !== priorityFilter) return false;
      return true;
    })
    .sort((a, b) => getDateValue(a.dueDate).localeCompare(getDateValue(b.dueDate))), [
    tasks,
    filter,
    priorityFilter,
  ]);
  const overdueCount = tasks.filter((task) =>
    task.status !== "completed" && getDateValue(task.dueDate) < today,
  ).length;

  function openForm(task) {
    setFormError("");
    setEditingId(task?._id ?? null);
    setTaskForm(task ? {
      title: task.title,
      description: task.description || "",
      priority: task.priority,
      dueDate: getDateValue(task.dueDate),
      status: task.status,
    } : { ...emptyTask, dueDate: getTodayValue() });
  }

  async function saveTask(values) {
    setSaving(true);
    setFormError("");
    try {
      await save(values, editingId);
      setTaskForm(null);
      setEditingId(null);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError, "Could not save this assignment."));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(task) {
    setDialog({
      title: "Delete assignment?",
      message: `“${task.title}” will be removed.`,
      confirmLabel: "Delete",
      onConfirm: async () => {
        setDialog(null);
        try {
          await remove(task._id);
        } catch (requestError) {
          setDialog({ title: "Could not delete assignment", message: getApiErrorMessage(requestError) });
        }
      },
    });
  }

  async function toggleTask(task) {
    setUpdatingId(task._id);
    try {
      const nextStatus = task.status === "completed" ? "pending" : "completed";
      await update(task._id, { status: nextStatus });
    } catch (requestError) {
      setDialog({ title: "Could not update assignment", message: getApiErrorMessage(requestError) });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScreenHeader
          eyebrow="Keep moving forward"
          title="Assignments"
          description="Small steps add up. Keep every deadline in sight."
          action={<View style={styles.addButton}><ActionButton title="+ Add" onPress={() => openForm()} /></View>}
        />
        <View style={styles.summary}>
          <Text style={styles.summaryValue}>{tasks.filter((task) => task.status !== "completed").length}</Text>
          <Text style={styles.summaryLabel}>open</Text>
          <View style={styles.summaryDivider} />
          <Text style={[styles.summaryValue, overdueCount > 0 && styles.overdueText]}>{overdueCount}</Text>
          <Text style={styles.summaryLabel}>overdue</Text>
          <View style={styles.summaryDivider} />
          <Text style={styles.summaryValue}>{tasks.filter((task) => task.status === "completed").length}</Text>
          <Text style={styles.summaryLabel}>done</Text>
        </View>

        <ErrorPanel message={error} onRetry={reload} />
        <View style={styles.filters}>
          {FILTERS.map((item) => (
            <FilterChip key={item} label={item} active={filter === item} onPress={() => setFilter(item)} />
          ))}
        </View>
        <View style={[styles.filters, styles.priorityFilters]}>
          {["All", ...PRIORITIES].map((item) => (
            <FilterChip
              key={item}
              label={item}
              active={priorityFilter === item}
              onPress={() => setPriorityFilter(item)}
              compact
            />
          ))}
        </View>

        {loading && tasks.length === 0 ? (
          <LoadingState label="Loading assignments..." />
        ) : visibleTasks.length === 0 ? (
          <EmptyState
            title={tasks.length ? "No assignments in this view" : "No assignments yet"}
            description={tasks.length ? "Change your filters to see other work." : "Add your first assignment to keep its deadline close."}
          />
        ) : (
          <FlatList
            data={visibleTasks}
            keyExtractor={(task) => task._id}
            contentContainerStyle={styles.list}
            refreshing={loading}
            onRefresh={reload}
            renderItem={({ item }) => (
              <TaskCard
                task={item}
                today={today}
                updating={updatingId === item._id}
                onToggle={() => toggleTask(item)}
                onEdit={() => openForm(item)}
                onDelete={() => confirmDelete(item)}
              />
            )}
          />
        )}
      </View>

      {taskForm ? (
        <RecordFormModal
          key={editingId || "new-task"}
          title={editingId ? "Edit assignment" : "Add assignment"}
          initialValues={taskForm}
          fields={[
            { key: "title", label: "Assignment title", placeholder: "e.g. Biology lab report", maxLength: 160 },
            { key: "description", label: "Description", placeholder: "What needs to be done?", multiline: true, maxLength: 2000 },
            { key: "priority", label: "Priority", type: "choice", options: PRIORITIES },
            { key: "dueDate", label: "Due date", type: "date" },
            { key: "status", label: "Status", type: "choice", options: STATUSES },
          ]}
          onClose={() => setTaskForm(null)}
          onSave={saveTask}
          saving={saving}
          error={formError}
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

function FilterChip({ label, active, onPress, compact = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, compact && styles.compactChip, active && styles.activeChip]}
    >
      <Text style={[styles.chipText, active && styles.activeChipText]}>{label}</Text>
    </Pressable>
  );
}

function TaskCard({ task, today, updating, onToggle, onEdit, onDelete }) {
  const dueDate = getDateValue(task.dueDate);
  const isOverdue = task.status !== "completed" && dueDate < today;
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.status === "completed", busy: updating }}
          accessibilityLabel={`${task.status === "completed" ? "Reopen" : "Complete"} ${task.title}`}
          disabled={updating}
          onPress={onToggle}
          style={[styles.check, task.status === "completed" && styles.checked]}
        >
          <Text style={styles.checkmark}>{task.status === "completed" ? "✓" : ""}</Text>
        </Pressable>
        <View style={styles.cardCopy}>
          <Text style={[styles.taskTitle, task.status === "completed" && styles.completedTitle]}>{task.title}</Text>
          {task.description ? <Text style={styles.description} numberOfLines={2}>{task.description}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${task.title}`} onPress={onEdit} hitSlop={8}>
          <Text style={styles.editText}>Edit</Text>
        </Pressable>
      </View>
      <View style={styles.cardBottom}>
        <Text style={[styles.dueDate, isOverdue && styles.overdueText]}>
          {isOverdue ? "Overdue · " : "Due · "}{formatDateLabel(task.dueDate)}
        </Text>
        <Text style={[styles.priority, task.priority === "High" && styles.highPriority]}>{task.priority || "Medium"}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${task.title}`} onPress={onDelete} hitSlop={8}>
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  addButton: { width: 82 },
  summary: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: colors.surface, borderRadius: 16, padding: 14, marginBottom: 18 },
  summaryValue: { color: colors.text, fontSize: 17, fontWeight: "800" },
  summaryLabel: { color: colors.muted, fontSize: 11 },
  summaryDivider: { width: 1, height: 23, backgroundColor: colors.border, marginHorizontal: 5 },
  overdueText: { color: colors.danger },
  filters: { flexDirection: "row", gap: 7, marginBottom: 10 },
  priorityFilters: { marginBottom: 16 },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 99, backgroundColor: colors.surface, paddingVertical: 8, paddingHorizontal: 13 },
  compactChip: { paddingVertical: 6, paddingHorizontal: 10 },
  activeChip: { backgroundColor: "#eeedff", borderColor: colors.primary },
  chipText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  activeChipText: { color: colors.primaryDark },
  list: { paddingBottom: 96, gap: 11 },
  card: { borderRadius: 17, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 15 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  check: { width: 23, height: 23, borderRadius: 8, borderWidth: 1.5, borderColor: "#cfd1e1", alignItems: "center", justifyContent: "center", marginTop: 1 },
  checked: { borderColor: colors.success, backgroundColor: colors.success },
  checkmark: { color: "#fff", fontSize: 14, fontWeight: "800" },
  cardCopy: { flex: 1 },
  taskTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  completedTitle: { color: colors.muted, textDecorationLine: "line-through" },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 },
  editText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  cardBottom: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: "#f0f0f5", marginTop: 13, paddingTop: 11 },
  dueDate: { flex: 1, color: colors.muted, fontSize: 11 },
  priority: { color: colors.muted, backgroundColor: "#f2f3f8", borderRadius: 7, paddingVertical: 4, paddingHorizontal: 7, fontSize: 10, fontWeight: "700" },
  highPriority: { color: "#b34637", backgroundColor: "#fff0eb" },
  deleteText: { color: colors.danger, fontSize: 11, fontWeight: "600" },
});
