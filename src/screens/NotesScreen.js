import { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Sharing from "expo-sharing";
import { useAuth } from "../context/AuthContext";
import { useMedia } from "../context/MediaContext";
import useRemoteList from "../hooks/useRemoteList";
import { getApiErrorMessage } from "../services/api";
import { copyText } from "../features/clipboard/clipboard";
import { shareText } from "../features/sharing/shareText";
import { formatDateLabel } from "../utils/dates";
import ActionButton from "../components/ActionButton";
import AppDialog from "../components/AppDialog";
import { EmptyState, ErrorPanel, LoadingState } from "../components/FeedbackPanel";
import RecordFormModal from "../components/RecordFormModal";
import ScreenHeader from "../components/ScreenHeader";
import colors from "../theme/colors";

const emptyNote = { title: "", subject: "", content: "" };

export default function NotesScreen({ navigation }) {
  const { user } = useAuth();
  const { capturedImage, savedFiles } = useMedia();
  const userId = user?.id || user?._id || "workspace";
  const { items: notes, loading, error, reload, save, remove } =
    useRemoteList("/notes", "notes", userId);
  const attachmentStorageKey = `campusmate_note_attachments_${userId}`;
  const [query, setQuery] = useState("");
  const [noteForm, setNoteForm] = useState(null);
  const [formAttachmentOptions, setFormAttachmentOptions] = useState([]);
  const [attachmentLocations, setAttachmentLocations] = useState({});
  const [attachmentsReady, setAttachmentsReady] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    let active = true;
    setAttachmentsReady(false);
    setAttachmentLocations({});
    setAttachmentError("");
    AsyncStorage.getItem(attachmentStorageKey).then((value) => {
      if (!active) return;
      if (!value) {
        setAttachmentsReady(true);
        return;
      }
      const saved = JSON.parse(value);
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
        throw new Error("The saved note attachment list has an invalid format.");
      }
      setAttachmentLocations(saved);
      setAttachmentError("");
      setAttachmentsReady(true);
    }).catch((storageError) => {
      if (active) {
        setAttachmentError(storageError.message || "Could not load note attachments.");
        setAttachmentsReady(true);
      }
    });
    return () => { active = false; };
  }, [attachmentStorageKey]);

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
    if (!attachmentsReady) {
      setAttachmentError("Please wait for saved note attachments to finish loading.");
      return;
    }
    setFormError("");
    setEditingId(note?._id ?? null);
    const localOptions = [
      ...(capturedImage ? [{
        id: `photo:${capturedImage.name}`,
        name: capturedImage.name,
        mimeType: capturedImage.type || "image/jpeg",
        kind: "photo",
        uri: capturedImage.uri,
      }] : []),
      ...savedFiles.map((file) => ({
        id: file.id || `file:${file.savedAt || file.name}:${file.name}`,
        name: file.name,
        mimeType: file.mimeType || "application/octet-stream",
        kind: "document",
        uri: file.uri,
      })),
    ];
    const existingAttachments = note?.attachments || [];
    const existingOptions = existingAttachments.map((attachment) => ({
      ...attachment,
      uri: attachmentLocations[note._id]?.[attachment.id],
    }));
    const options = [...localOptions];
    existingOptions.forEach((attachment) => {
      if (!options.some((option) => option.id === attachment.id)) options.push(attachment);
    });
    setFormAttachmentOptions(options);
    setNoteForm(note ? {
      title: note.title,
      subject: note.subject || "",
      content: note.content || "",
      attachments: existingAttachments.map((attachment) => attachment.id),
    } : { ...emptyNote, attachments: [] });
  }

  async function saveNote(values) {
    setFormError("");
    if (!values.title.trim() || !values.content.trim()) {
      setFormError("Add a title and some note content before saving.");
      return;
    }

    setSaving(true);
    try {
      const attachments = formAttachmentOptions
        .filter((attachment) => (values.attachments || []).includes(attachment.id))
        .map(({ id, name, mimeType, kind, uri }) => ({ id, name, mimeType, kind, uri }));
      const response = await save({
        ...values,
        title: values.title.trim(),
        subject: values.subject.trim(),
        content: values.content.trim(),
        attachments: attachments.map(({ id, name, mimeType, kind }) => ({ id, name, mimeType, kind })),
      }, editingId);
      const savedNote = response?.note ?? response;
      const noteId = savedNote?._id ?? editingId;
      if (!noteId && attachments.length) {
        throw new Error("The server saved the note without returning its ID, so attachments could not be linked.");
      }
      if (noteId) {
        const nextLocations = { ...attachmentLocations };
        if (attachments.some((attachment) => attachment.uri)) {
          nextLocations[noteId] = Object.fromEntries(
            attachments.filter((attachment) => attachment.uri).map(({ id, uri }) => [id, uri]),
          );
        } else {
          delete nextLocations[noteId];
        }
        try {
          await AsyncStorage.setItem(attachmentStorageKey, JSON.stringify(nextLocations));
        } catch {
          throw new Error("The note was saved, but local attachment links could not be saved.");
        }
        setAttachmentLocations(nextLocations);
      }
      setNoteForm(null);
      setEditingId(null);
    } catch (requestError) {
      setFormError(requestError.isAxiosError
        ? getApiErrorMessage(requestError, "Could not save this note.")
        : requestError.message || "Could not save this note.");
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(note) {
    setDialog({
      title: "Delete note?",
      message: `“${note.title}” will be removed.`,
      confirmLabel: "Delete",
      onConfirm: async () => {
        setDialog(null);
        try {
          await remove(note._id);
          const nextLocations = { ...attachmentLocations };
          delete nextLocations[note._id];
          await AsyncStorage.setItem(attachmentStorageKey, JSON.stringify(nextLocations));
          setAttachmentLocations(nextLocations);
        } catch (requestError) {
          showMessage("Could not delete note", getApiErrorMessage(requestError));
        }
      },
    });
  }

  function showMessage(title, message) {
    setDialog({ title, message });
  }

  async function handleCopy(note) {
    try {
      await copyText(`${note.title}\n${note.content}`);
      showMessage("Copied", "Your note is ready to paste.");
    } catch (copyError) {
      showMessage("Could not copy note", copyError.message);
    }
  }

  async function handleShare(note) {
    try {
      await shareText(`${note.title}${note.subject ? ` · ${note.subject}` : ""}\n\n${note.content}`);
    } catch (shareError) {
      showMessage("Could not share note", shareError.message);
    }
  }

  async function handleOpenAttachment(note, attachment) {
    const uri = attachmentLocations[note._id]?.[attachment.id];
    if (!uri) {
      showMessage("File is not on this device", "This attachment was added on another device or is no longer available locally.");
      return;
    }
    try {
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error("Opening files is not supported on this device.");
      }
      await Sharing.shareAsync(uri, { mimeType: attachment.mimeType });
    } catch (openError) {
      showMessage("Could not open attachment", openError.message || "Try opening the file from Study Documents.");
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <ScreenHeader
          eyebrow="Keep useful ideas close"
          title="Study Notes"
          description="Save what you learn, organised by subject."
          action={<View style={styles.addButton}><ActionButton title="Scan My Notes" onPress={() => navigation.navigate('Camera')} /><ActionButton title="+ Note" onPress={() => openForm()} /></View>}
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
        {attachmentError ? <Text accessibilityRole="alert" style={styles.attachmentError}>{attachmentError}</Text> : null}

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
                onOpenAttachment={(attachment) => handleOpenAttachment(item, attachment)}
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
            {
              key: "attachments",
              label: "Attachments",
              type: "multiChoice",
              options: formAttachmentOptions.map((attachment) => ({
                value: attachment.id,
                label: attachment.name,
              })),
              hint: "Choose a captured photo or saved document. The file stays on this device; only its name and type are synced with the note.",
            },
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

function NoteCard({ note, onEdit, onDelete, onCopy, onShare, onOpenAttachment }) {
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
      {note.attachments?.length ? (
        <View style={styles.attachments}>
          {note.attachments.map((attachment) => (
            <TextButton
              key={attachment.id}
              title={`📎 ${attachment.name}`}
              onPress={() => onOpenAttachment(attachment)}
            />
          ))}
        </View>
      ) : null}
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
  attachments: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 10 },
  attachmentError: { color: colors.danger, fontSize: 11, marginBottom: 8 },
  spacer: { flex: 1 },
});
