import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppDialog from "../../components/AppDialog";
import colors from "../../theme/colors";
import { copyText, readClipboard } from "./clipboard";

export default function ClipboardScreen() {
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState(null);

  async function copy() {
    if (!text.trim()) {
      setDialog({ title: "Nothing to copy", message: "Type or paste study text into the box first." });
      return;
    }
    setLoading(true);
    try {
      await copyText(text);
      setFeedback("Copied to your device clipboard.");
    } catch (error) {
      setFeedback("");
      setDialog({ title: "Could not copy text", message: error.message });
    } finally {
      setLoading(false);
    }
  }

  async function paste() {
    setLoading(true);
    try {
      const clipboardText = await readClipboard();
      setText(clipboardText);
      setFeedback(clipboardText ? "Pasted from your device clipboard." : "Your clipboard is empty.");
    } catch (error) {
      setFeedback("");
      setDialog({ title: "Could not read clipboard", message: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Study clipboard</Text>
        <Text style={styles.description}>Copy or paste text between notes and other apps on your device.</Text>
        <TextInput
          accessibilityLabel="Clipboard text"
          value={text}
          onChangeText={setText}
          multiline
          placeholder="Type study text here, or paste it from another app..."
          placeholderTextColor="#a1a4b6"
          style={styles.input}
        />
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" disabled={loading} onPress={copy} style={styles.primary}>
            <Text style={styles.primaryText}>{loading ? "Working..." : "Copy text"}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={loading} onPress={paste} style={styles.secondary}>
            <Text style={styles.secondaryText}>Paste text</Text>
          </Pressable>
        </View>
        {feedback ? <Text accessibilityRole="status" style={styles.feedback}>{feedback}</Text> : null}
      </View>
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
  container: { padding: 22 },
  title: { color: colors.text, fontSize: 23, fontWeight: "800" },
  description: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 7, marginBottom: 18 },
  input: { minHeight: 220, borderWidth: 1, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.surface, color: colors.text, fontSize: 14, padding: 15, textAlignVertical: "top" },
  actions: { flexDirection: "row", gap: 10, marginTop: 13 },
  primary: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 13, backgroundColor: colors.primary },
  primaryText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  secondary: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 13, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.surface },
  secondaryText: { color: colors.primary, fontSize: 13, fontWeight: "700" },
  feedback: { color: colors.success, fontSize: 12, marginTop: 14, textAlign: "center" },
});
