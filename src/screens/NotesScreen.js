import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import useRemoteList from "../hooks/useRemoteList";
import { getApiErrorMessage } from "../services/api";
import { copyText } from "../../4.Clipboard/clipboard";
import { shareText } from "../../5.Share/shareText";
import { formatDateLabel } from "../utils/dates";
import ActionButton from "../components/ActionButton";
import { EmptyState, ErrorPanel, LoadingState } from "../components/FeedbackPanel";
import RecordFormModal from "../components/RecordFormModal";
import ScreenHeader from "../components/ScreenHeader";
import colors from "../theme/colors";

const emptyNote = { title: "", subject: "", content: "" };

export default function NotesScreen() {
  const { user } = useAuth();
  const { items: notes, loading, error, reload, save, remove } =
    useRemoteList("/notes", "notes", user?.id || user?._id);
  const [query, setQuery] = useState("");
  const [noteForm, setNoteForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const filteredNotes = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return [...notes]
      .filter((note) => !searchTerm || [
        note.title,
        note.subject,
        note.content,
      ].some((value) => String(value || "").toLowerCase().includes(searchTerm)))
      .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
  }, [notes, query]);

  function openForm(note) {
    setFormError("");
    setEditingId(note?._id ?? null);
    setNoteForm(note ? {
      title: note.title,
      subject: note.subject || "",
      content: note.content || "",
    } : { ...emptyNote });
  }

  async function saveNote(values) {
    setFormError("");
    if (!values.title.trim() || !values.content.trim()) {
      setFormError("Add a title and some note content before saving.");
      return;
    }

    setSaving(true);
    try {
      await save({
        ...values,
        title: values.title.trim(),
        subject: values.subject.trim(),
        content: values.content.trim(),
      }, editingId);
      setNoteForm(null);
      setEditingId(null);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError, "Could not save this note."));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(note) {
    Alert.alert("Delete note?", `“${note.title}” will be removed.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await remove(note._id);
          } catch (requestError) {
            Alert.alert("Could not delete note", getApiErrorMessage(requestError));
          }
        },
      },
    ]);
  }

  async function handleCopy(note) {
    try {
      await copyText(`${note.title}\n${note.content}`);
      Alert.alert("Copied", "Your note is ready to paste.");
    } catch (copyError) {
      Alert.alert("Could not copy note", copyError.message);
    }
  }

  async function handleShare(note) {
    try {
      await shareText(`${note.title}${note.subject ? ` · ${note.subject}` : ""}\n\n${note.content}`);
    } catch (shareError) {
      Alert.alert("Could not share note", shareError.message);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScreenHeader
          eyebrow="Keep useful ideas close"
          title="Study Notes"
          description="Save what you learn, organised by subject."
          action={<View style={styles.addButton}><ActionButton title="+ Note" onPress={() => openForm()} /></View>}
        />
        <TextInput
          accessibilityLabel="Search notes"
          value={query}
          onChangeText={setQuery}
          placeholder="Search title, subject or content"
          placeholderTextColor="#a1a4b6"
          style={styles.search}
          autoCapitalize="none"
        />
        <ErrorPanel message={error} onRetry={reload} />

        {loading && notes.length === 0 ? (
          <LoadingState label="Loading your notes..." />
        ) : filteredNotes.length === 0 ? (
          <EmptyState
            title={notes.length ? "No notes match your search" : "No notes yet"}
            description={notes.length ? "Try a different search term." : "Create a note to collect your class and study ideas."}
          />
        ) : (
          <FlatList
            data={filteredNotes}
            keyExtractor={(note) => note._id}
            contentContainerStyle={styles.list}
            refreshing={loading}
            onRefresh={reload}
            renderItem={({ item }) => (
              <NoteCard
                note={item}
                onEdit={() => openForm(item)}
                onDelete={() => confirmDelete(item)}
                onCopy={() => handleCopy(item)}
                onShare={() => handleShare(item)}
              />
            )}
          />
        )}
      </View>

      {noteForm ? (
        <RecordFormModal
          key={editingId || "new-note"}
          title={editingId ? "Edit study note" : "Create study note"}
          initialValues={noteForm}
          fields={[
            { key: "title", label: "Title", placeholder: "e.g. Cell structure", maxLength: 160 },
            { key: "subject", label: "Subject", placeholder: "e.g. Biology", maxLength: 100 },
            { key: "content", label: "Note content", placeholder: "Write down the key ideas...", multiline: true, maxLength: 12000 },
          ]}
          onClose={() => setNoteForm(null)}
          onSave={saveNote}
          saving={saving}
          error={formError}
        />
      ) : null}
    </SafeAreaView>
  );
}

function NoteCard({ note, onEdit, onDelete, onCopy, onShare }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleWrap}>
          <Text style={styles.noteTitle} numberOfLines={1}>{note.title}</Text>
          <Text style={styles.subject}>{note.subject || "General"}</Text>
        </View>
        <Text style={styles.date}>{formatDateLabel(note.updatedAt || note.createdAt)}</Text>
      </View>
      <Text style={styles.content} numberOfLines={4}>{note.content}</Text>
      <View style={styles.actions}>
        <TextButton title="Copy" onPress={onCopy} />
        <TextButton title="Share" onPress={onShare} />
        <View style={styles.spacer} />
        <TextButton title="Edit" onPress={onEdit} />
        <TextButton title="Delete" onPress={onDelete} danger />
      </View>
    </View>
  );
}

function TextButton({ title, onPress, danger = false }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={styles.textButton}>
      <Text style={[styles.textButtonLabel, danger && styles.danger]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  addButton: { width: 82 },
  search: { height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 14, backgroundColor: colors.surface, color: colors.text, fontSize: 13, marginBottom: 15 },
  list: { paddingBottom: 28, gap: 12 },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 17, backgroundColor: colors.surface, padding: 15 },
  cardHeader: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  cardTitleWrap: { flex: 1 },
  noteTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  subject: { color: colors.primary, fontSize: 11, fontWeight: "700", marginTop: 4 },
  date: { color: colors.muted, fontSize: 10 },
  content: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 13 },
  actions: { flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: "#f0f0f5", marginTop: 13, paddingTop: 11, gap: 16 },
  textButton: { paddingVertical: 2 },
  textButtonLabel: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  danger: { color: colors.danger },
  spacer: { flex: 1 },
});
