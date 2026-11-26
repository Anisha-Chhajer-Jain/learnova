import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import colors from "../constants/theme";

export default function ActionButton({ title, onPress, loading = false, disabled = false, secondary = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        pressed && !disabled && styles.pressed,
        (disabled || loading) && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? colors.primary : "#ffffff"} />
      ) : (
        <Text style={[styles.label, secondary && styles.secondaryLabel]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: colors.primary || "#4f46e5",
    paddingHorizontal: 20,
  },
  secondary: { backgroundColor: colors.surface || "#fff", borderWidth: 1, borderColor: colors.border || "#e0e0e0" },
  label: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  secondaryLabel: { color: colors.primary || "#4f46e5" },
  pressed: { opacity: 0.86 },
  disabled: { opacity: 0.55 },
});
