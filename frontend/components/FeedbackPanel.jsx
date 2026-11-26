import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import colors from "../constants/theme";

export function LoadingState({ label = "Loading your workspace..." }) {
  return (
    <View accessibilityRole="progressbar" style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export function ErrorPanel({ message, onRetry }) {
  if (!message) return null;
  return (
    <View style={styles.error}>
      <Text style={styles.errorText}>{message}</Text>
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({ title = "Nothing here", description = "" }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description ? <Text style={styles.muted}>{description}</Text> : null}
    </View>
  );
}

export default {
  LoadingState,
  ErrorPanel,
  EmptyState,
};

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center", paddingVertical: 36, gap: 10 },
  muted: { color: colors.muted || "#666", fontSize: 13, lineHeight: 20, textAlign: "center" },
  error: { borderWidth: 1, borderColor: "#f3ccd2", borderRadius: 14, backgroundColor: "#fff1f3", padding: 14, marginBottom: 14 },
  errorText: { color: colors.danger || "#d9383a", fontSize: 13, lineHeight: 19 },
  retry: { alignSelf: "flex-start", marginTop: 10, paddingVertical: 4 },
  retryText: { color: colors.primaryDark || "#2d2580", fontSize: 13, fontWeight: "700" },
  empty: { alignItems: "center", borderWidth: 1, borderStyle: "dashed", borderColor: colors.border || "#e0e0e0", borderRadius: 18, backgroundColor: colors.surface || "#fff", padding: 24, marginVertical: 8 },
  emptyTitle: { color: colors.text || "#1a1a2e", fontSize: 15, fontWeight: "700", marginBottom: 6 },
});
