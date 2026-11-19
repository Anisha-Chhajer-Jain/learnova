import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import colors from "../theme/colors";

export default function AppDialog({
  visible,
  title,
  message,
  confirmLabel,
  onCancel,
  onConfirm,
}) {
  if (!visible) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable
          accessibilityLabel="Close dialog"
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={onCancel} style={styles.cancel}>
              <Text style={styles.cancelText}>{confirmLabel ? "Cancel" : "Close"}</Text>
            </Pressable>
            {confirmLabel ? (
              <Pressable accessibilityRole="button" onPress={onConfirm} style={styles.confirm}>
                <Text style={styles.confirmText}>{confirmLabel}</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: "rgba(25, 27, 55, 0.42)" },
  card: { width: "100%", maxWidth: 380, borderRadius: 18, backgroundColor: colors.surface, padding: 20 },
  title: { color: colors.text, fontSize: 16, fontWeight: "800" },
  message: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 9 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 9, marginTop: 20 },
  cancel: { minHeight: 38, justifyContent: "center", borderRadius: 10, backgroundColor: "#f0eff7", paddingHorizontal: 15 },
  cancelText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  confirm: { minHeight: 38, justifyContent: "center", borderRadius: 10, backgroundColor: colors.danger, paddingHorizontal: 15 },
  confirmText: { color: "#fff", fontSize: 11, fontWeight: "700" },
});
