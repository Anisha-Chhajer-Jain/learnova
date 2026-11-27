import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { FontAwesome5 } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useAuth } from "../../context/AuthContext";
import useRemoteList from "../../hooks/useRemoteList";
import useResponsive from "../../hooks/useResponsive";
import { getApiErrorMessage } from "../../services/api";
import { formatDateLabel } from "../../utils/dates";
import ActionButton from "../../components/ActionButton";
import AppDialog from "../../components/AppDialog";
import { EmptyState, ErrorPanel, LoadingState } from "../../components/FeedbackPanel";
import RecordFormModal from "../../components/RecordFormModal";
import ScreenHeader from "../../components/ScreenHeader";
import colors from "../../constants/theme";

const emptyNote = { title: "", subject: "", content: "" };

export default function NotesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer, columns } = useResponsive();
  const userId = user?.id || user?._id || "workspace";
  const { items: notes, loading, error, reload, save, remove } =
    useRemoteList("/notes", "notes", userId);

  const [query, setQuery] = useState("");
  const [noteForm, setNoteForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState(null);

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
    if (!values.title?.trim()) {
      setFormError("Please enter a note title.");
      return;
    }
    setSaving(true);
    try {
      await save(values, editingId);
      setNoteForm(null);
      setEditingId(null);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError, "Could not save this note."));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(note) {
    setDialog({
      title: "Delete note?",
      message: `“${note.title}” will be permanently deleted.`,
      confirmLabel: "Delete",
      onConfirm: async () => {
        setDialog(null);
        try {
          await remove(note._id);
        } catch (requestError) {
          setDialog({ title: "Could not delete note", message: getApiErrorMessage(requestError) });
        }
      },
    });
  }

  async function handleCopy(note) {
    try {
      const text = `${note.title}\n${note.subject ? `Subject: ${note.subject}\n` : ""}\n${note.content || ""}`;
      await Clipboard.setStringAsync(text);
      setDialog({ title: "Copied", message: `"${note.title}" copied to clipboard.` });
    } catch {
      setDialog({ title: "Copy", message: "Could not copy note text." });
    }
  }

  async function handleShare(note) {
    try {
      const text = `${note.title}\n\n${note.content || ""}`;
      await Share.share({ title: note.title, message: text });
    } catch {}
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
        <ScreenHeader
          eyebrow="Knowledge base"
          title="Study Notes"
          description="Capture insights, lecture notes, and revision points."
          action={<View style={styles.addButton}><ActionButton title="+ Add" onPress={() => openForm()} /></View>}
        />

        <TextInput
          accessibilityLabel="Search notes"
          value={query}
          onChangeText={setQuery}
          placeholder="Search by title, subject, or content..."
          placeholderTextColor="#a1a4b6"
          style={styles.search}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.toolsBar}
        >
          <Pressable onPress={() => router.push("/notes/subjects")} style={styles.toolPill}>
            <FontAwesome5 name="book" size={12} color={colors.primary} />
            <Text style={styles.toolPillText}>Subjects</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/notes/pdf-library")} style={styles.toolPill}>
            <FontAwesome5 name="file-pdf" size={12} color="#dc2626" />
            <Text style={styles.toolPillText}>PDF Library</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/notes/bookmarks")} style={styles.toolPill}>
            <FontAwesome5 name="bookmark" size={12} color="#d97706" />
            <Text style={styles.toolPillText}>Bookmarks</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/notes/ocr-scanner")} style={styles.toolPill}>
            <FontAwesome5 name="camera" size={12} color="#059669" />
            <Text style={styles.toolPillText}>OCR Scanner</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/notes/voice-notes")} style={styles.toolPill}>
            <FontAwesome5 name="microphone" size={12} color="#7c3aed" />
            <Text style={styles.toolPillText}>Voice Notes</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/ai-assistant/ai-notes")} style={styles.toolPill}>
            <FontAwesome5 name="robot" size={12} color={colors.primary} />
            <Text style={styles.toolPillText}>AI Generator</Text>
          </Pressable>
        </ScrollView>

        {error ? <ErrorPanel message={error} onRetry={reload} /> : null}

        {loading && notes.length === 0 ? (
          <LoadingState label="Loading your notes..." />
        ) : filteredNotes.length === 0 ? (
          <EmptyState
            title={query.trim() ? "No notes found" : "Your notebook is empty"}
            description={query.trim()
              ? "Try searching for a different keyword or subject."
              : "Capture your first note using the + Add button."}
          />
        ) : (
          <FlatList
            key={`notes-cols-${columns}`}
            data={filteredNotes}
            numColumns={columns}
            columnWrapperStyle={columns > 1 ? { gap: 12 } : undefined}
            keyExtractor={(note) => note._id || String(note.id)}
            contentContainerStyle={styles.list}
            refreshing={loading}
            onRefresh={reload}
            renderItem={({ item }) => (
              <View style={columns > 1 ? { flex: 1 } : undefined}>
                <NoteCard
                  note={item}
                  onEdit={() => openForm(item)}
                  onDelete={() => confirmDelete(item)}
                  onCopy={() => handleCopy(item)}
                  onShare={() => handleShare(item)}
                  onListen={() => {
                    router.push({
                      pathname: "/ai-assistant/text-to-speech",
                      params: {
                        title: item.title,
                        subject: item.subject || "General Notes",
                        content: item.content || item.title,
                      },
                    });
                  }}
                />
              </View>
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
            { key: "title", label: "Title", placeholder: "e.g. Chapter 2 Notes", maxLength: 160 },
            { key: "subject", label: "Subject", placeholder: "e.g. History, Math", maxLength: 100 },
            { key: "content", label: "Note content", placeholder: "Write down the key ideas...", multiline: true, maxLength: 12000 },
          ]}
          onClose={() => setNoteForm(null)}
          onSave={saveNote}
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

function NoteCard({ note, onEdit, onDelete, onCopy, onShare, onListen }) {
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
        <TextButton title="Listen" onPress={onListen} />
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
  safeArea: { flex: 1, backgroundColor: colors.background || "#f8f9fc" },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  addButton: { width: 82 },
  search: { height: 48, borderWidth: 1, borderColor: colors.border || "#e0e0e0", borderRadius: 14, paddingHorizontal: 14, backgroundColor: colors.surface || "#fff", color: colors.text || "#1a1a2e", fontSize: 13, marginBottom: 15 },
  list: { paddingBottom: 28, gap: 12 },
  card: { borderWidth: 1, borderColor: colors.border || "#e0e0e0", borderRadius: 17, backgroundColor: colors.surface || "#fff", padding: 15, marginBottom: 10 },
  cardHeader: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  cardTitleWrap: { flex: 1, minWidth: 0 },
  noteTitle: { color: colors.text || "#1a1a2e", fontSize: 15, fontWeight: "800" },
  subject: { color: colors.primary || "#4f46e5", fontSize: 11, fontWeight: "700", marginTop: 4 },
  date: { color: colors.muted || "#666", fontSize: 10 },
  content: { color: colors.muted || "#666", fontSize: 13, lineHeight: 20, marginTop: 13 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", borderTopWidth: 1, borderTopColor: "#f0f0f5", marginTop: 13, paddingTop: 11, gap: 16 },
  textButton: { paddingVertical: 2 },
  textButtonLabel: { color: colors.primary || "#4f46e5", fontSize: 11, fontWeight: "700" },
  danger: { color: colors.danger || "#d9383a" },
  spacer: { flex: 1 },
  toolsBar: { gap: 8, paddingBottom: 14 },
  toolPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.surface || '#fff',
    borderWidth: 1,
    borderColor: colors.border || '#e0e0e0',
  },
  toolPillText: { fontSize: 12, fontWeight: '700', color: colors.text || '#1a1a2e' },
});
