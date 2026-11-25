import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Sharing from "expo-sharing";
import AppDialog from "../../components/AppDialog";
import { useMedia } from "../../context/MediaContext";
import { shareText } from "./shareText";
import colors from "../../theme/colors";

export default function ShareScreen() {
  const { savedFiles } = useMedia();
  const [text, setText] = useState("");
  const [busyFile, setBusyFile] = useState("");
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);

  async function shareMessage() {
    setError("");
    try {
      await shareText(text.trim());
    } catch (shareError) {
      setError(shareError.message || "Could not open the share sheet.");
    }
  }

  async function shareFile(file) {
    setBusyFile(file.uri);
    setError("");
    try {
      const available = await Sharing.isAvailableAsync();
      if (!available) {
        setError("File sharing is not available on this device.");
        return;
      }
      await Sharing.shareAsync(file.uri, { mimeType: file.mimeType });
    } catch (shareError) {
      setDialog({
        title: "Could not share file",
        message: shareError.message || "Try opening the file on this device.",
      });
    } finally {
      setBusyFile("");
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Share study material</Text>
        <Text style={styles.description}>Use your device’s native share sheet to send text or supported study files.</Text>
        <TextInput
          accessibilityLabel="Text to share"
          value={text}
          onChangeText={setText}
          multiline
          placeholder="Write a study plan, class summary or message..."
          placeholderTextColor="#a1a4b6"
          style={styles.input}
        />
        <Pressable accessibilityRole="button" onPress={shareMessage} style={styles.primary}>
          <Text style={styles.primaryText}>Share text</Text>
        </Pressable>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

        <Text style={styles.sectionTitle}>Files saved in this app</Text>
        {savedFiles.length ? savedFiles.map((file) => (
          <View key={file.uri} style={styles.fileRow}>
            <View style={styles.fileCopy}>
              <Text numberOfLines={1} style={styles.fileName}>{file.name}</Text>
              <Text style={styles.fileType}>{file.mimeType || "Study document"}</Text>
            </View>
            <Pressable accessibilityRole="button" disabled={busyFile === file.uri} onPress={() => shareFile(file)} style={styles.shareButton}>
              <Text style={styles.shareText}>{busyFile === file.uri ? "Opening..." : "Share"}</Text>
            </Pressable>
          </View>
        )) : (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Import a document in Study Documents to share a file here.</Text>
          </View>
        )}
      </ScrollView>
      <AppDialog
        visible={Boolean(dialog)}
        title={dialog?.title}
        message={dialog?.message}
        onCancel={() => setDialog(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 22, paddingBottom: 32 },
  title: { color: colors.text, fontSize: 23, fontWeight: "800" },
  description: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 7, marginBottom: 17 },
  input: { minHeight: 135, borderWidth: 1, borderColor: colors.border, borderRadius: 15, backgroundColor: colors.surface, color: colors.text, fontSize: 13, padding: 14, textAlignVertical: "top" },
  primary: { minHeight: 48, borderRadius: 13, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginTop: 12 },
  primaryText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 11, padding: 11, marginTop: 12, fontSize: 12, lineHeight: 18 },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "800", marginTop: 26, marginBottom: 10 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, padding: 13, marginBottom: 8 },
  fileCopy: { flex: 1 },
  fileName: { color: colors.text, fontSize: 12, fontWeight: "700" },
  fileType: { color: colors.muted, fontSize: 10, marginTop: 4 },
  shareButton: { borderRadius: 10, backgroundColor: "#eeedff", paddingVertical: 8, paddingHorizontal: 13 },
  shareText: { color: colors.primary, fontSize: 11, fontWeight: "800" },
  empty: { borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, borderRadius: 14, padding: 18 },
  emptyText: { color: colors.muted, textAlign: "center", fontSize: 12, lineHeight: 18 },
});
