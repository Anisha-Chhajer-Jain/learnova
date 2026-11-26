// Simple AppDialog component
import React from "react";
import { Modal, View, Text, Pressable, StyleSheet } from "react-native";
import useResponsive from "../hooks/useResponsive";
import colors from "../constants/theme";

export default function AppDialog({ visible, title, message, confirmLabel = "OK", onCancel, onConfirm }) {
  const { dialogWidth } = useResponsive();
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { width: dialogWidth, maxWidth: 440 }]}>
          {title && <Text style={styles.title}>{title}</Text>}
          {message && <Text style={styles.message}>{message}</Text>}
          <View style={styles.actions}>
            {onCancel && (
              <Pressable onPress={onCancel} style={styles.button}>
                <Text style={styles.buttonText}>Cancel</Text>
              </Pressable>
            )}
            {onConfirm && (
              <Pressable onPress={onConfirm} style={styles.button}>
                <Text style={styles.buttonText}>{confirmLabel}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" },
  dialog: { backgroundColor: colors.surface, padding: 20, borderRadius: 8, width: "80%" },
  title: { fontSize: 18, fontWeight: "600", marginBottom: 8, color: colors.text },
  message: { fontSize: 14, marginBottom: 12, color: colors.text },
  actions: { flexDirection: "row", justifyContent: "flex-end" },
  button: { marginLeft: 12 },
  buttonText: { color: colors.primary, fontSize: 14 },
});