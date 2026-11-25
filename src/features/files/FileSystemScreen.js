import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import AppDialog from "../../components/AppDialog";
import { useMedia } from "../../context/MediaContext";
import colors from "../../theme/colors";

const SAVED_FILES_KEY = "campusmate_saved_files";
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["pdf", "txt", "doc", "docx", "ppt", "pptx"]);

function getExtension(name) {
  return name.includes(".") ? name.split(".").pop().toLowerCase() : "";
}

function getFileType(asset) {
  if (asset.mimeType) return asset.mimeType;
  const extension = getExtension(asset.name);
  return {
    pdf: "application/pdf",
    txt: "text/plain",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  }[extension] || "application/octet-stream";
}

export default function FileSystemScreen() {
  const { savedFiles, setSavedFiles } = useMedia();
  const [busy, setBusy] = useState(false);
  const [busyFile, setBusyFile] = useState("");
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);

  const loadFiles = useCallback(async () => {
    try {
      const saved = await AsyncStorage.getItem(SAVED_FILES_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) {
        throw new Error("The saved document list has an invalid format.");
      }

      const available = [];
      for (const file of parsed) {
        const info = await FileSystem.getInfoAsync(file.uri);
        if (info.exists) available.push(file);
      }
      setSavedFiles(available);
      if (available.length !== parsed.length) {
        await AsyncStorage.setItem(SAVED_FILES_KEY, JSON.stringify(available));
      }
      setError("");
    } catch (loadError) {
      setError(loadError.message || "Could not load saved documents.");
    }
  }, [setSavedFiles]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  async function importDocuments() {
    setBusy(true);
    setError("");
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "text/plain",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/vnd.ms-powerpoint",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        ],
        copyToCacheDirectory: true,
        multiple: true,
      });
      if (result.canceled) return;

      const directory = `${FileSystem.documentDirectory}study-documents/`;
      await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
      const addedFiles = [];
      const rejectedFiles = [];

      for (const asset of result.assets) {
        const extension = getExtension(asset.name);
        const info = asset.size == null
          ? await FileSystem.getInfoAsync(asset.uri, { size: true })
          : { size: asset.size };
        if (!Number.isFinite(info.size)) {
          rejectedFiles.push(`${asset.name}: file size could not be checked.`);
          continue;
        }
        if (!ALLOWED_EXTENSIONS.has(extension)) {
          rejectedFiles.push(`${asset.name}: unsupported file type.`);
          continue;
        }
        if (info.size > MAX_FILE_SIZE) {
          rejectedFiles.push(`${asset.name}: larger than the 20 MB limit.`);
          continue;
        }

        const uri = `${directory}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
        await FileSystem.copyAsync({ from: asset.uri, to: uri });
        addedFiles.push({
          uri,
          name: asset.name,
          mimeType: getFileType(asset),
          size: info.size,
          savedAt: new Date().toISOString(),
        });
      }

      const updatedFiles = [...addedFiles, ...savedFiles];
      await AsyncStorage.setItem(SAVED_FILES_KEY, JSON.stringify(updatedFiles));
      setSavedFiles(updatedFiles);
      setError(rejectedFiles.length
        ? `Some files were not imported:\n${rejectedFiles.join("\n")}`
        : "");
    } catch (importError) {
      setError(importError.message || "Could not import these documents.");
    } finally {
      setBusy(false);
    }
  }

  async function openFile(file) {
    setBusyFile(file.uri);
    setError("");
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) throw new Error("Opening files is not supported on this device.");
      await Sharing.shareAsync(file.uri, { mimeType: file.mimeType });
    } catch (openError) {
      setError(openError.message || "Could not open this document.");
    } finally {
      setBusyFile("");
    }
  }

  function removeFile(file) {
    setDialog({
      title: "Delete saved document?",
      message: `${file.name} will be removed from this device.`,
      confirmLabel: "Delete",
      onConfirm: async () => {
        setDialog(null);
        try {
          await FileSystem.deleteAsync(file.uri, { idempotent: true });
          const updatedFiles = savedFiles.filter((item) => item.uri !== file.uri);
          await AsyncStorage.setItem(SAVED_FILES_KEY, JSON.stringify(updatedFiles));
          setSavedFiles(updatedFiles);
        } catch (deleteError) {
          setError(deleteError.message || "Could not delete this document.");
        }
      },
    });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Study documents</Text>
        <Text style={styles.description}>Save supported PDF, text, Word and PowerPoint files on this device. Files stay local and are limited to 20 MB each.</Text>
        <Pressable accessibilityRole="button" disabled={busy} onPress={importDocuments} style={styles.primary}>
          <Text style={styles.primaryText}>{busy ? "Importing..." : "+ Import documents"}</Text>
        </Pressable>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Text style={styles.sectionTitle}>Saved on this device · {savedFiles.length}</Text>
        {savedFiles.length ? (
          <FlatList
            data={savedFiles}
            keyExtractor={(item) => item.uri}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <View style={styles.file}>
                <View style={styles.fileCopy}>
                  <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.fileType}>{item.mimeType} · {formatBytes(item.size)}</Text>
                </View>
                <Pressable accessibilityRole="button" disabled={busyFile === item.uri} onPress={() => openFile(item)} style={styles.openButton}>
                  <Text style={styles.openText}>{busyFile === item.uri ? "Opening..." : "Open"}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${item.name}`} onPress={() => removeFile(item)} hitSlop={8} style={styles.deleteButton}>
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            )}
          />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No documents saved yet</Text>
            <Text style={styles.emptyText}>Imported documents can be opened or shared from this device.</Text>
          </View>
        )}
      </View>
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

function formatBytes(bytes) {
  if (!bytes) return "Size unknown";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: 20 },
  title: { color: colors.text, fontSize: 23, fontWeight: "800" },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 16 },
  primary: { minHeight: 48, borderRadius: 13, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 11, padding: 11, marginTop: 12, fontSize: 12, lineHeight: 18 },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "800", marginTop: 24, marginBottom: 10 },
  list: { gap: 8, paddingBottom: 24 },
  file: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, padding: 12 },
  fileCopy: { flex: 1 },
  fileName: { color: colors.text, fontSize: 12, fontWeight: "700" },
  fileType: { color: colors.muted, fontSize: 9, marginTop: 4 },
  openButton: { backgroundColor: "#eeedff", borderRadius: 9, paddingVertical: 8, paddingHorizontal: 10 },
  openText: { color: colors.primary, fontSize: 10, fontWeight: "800" },
  deleteButton: { paddingVertical: 8, paddingHorizontal: 4 },
  deleteText: { color: colors.danger, fontSize: 10, fontWeight: "700" },
  empty: { borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, borderRadius: 14, padding: 18 },
  emptyTitle: { color: colors.text, fontSize: 13, fontWeight: "700", textAlign: "center" },
  emptyText: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 6 },
});
