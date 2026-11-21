import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import colors from "../theme/colors";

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

export function EmptyState({ title, description }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.muted}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center", paddingVertical: 36, gap: 10 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: "center" },
  error: { borderWidth: 1, borderColor: "#f3ccd2", borderRadius: 14, backgroundColor: "#fff1f3", padding: 14, marginBottom: 14 },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  retry: { alignSelf: "flex-start", marginTop: 10, paddingVertical: 4 },
  retryText: { color: colors.primaryDark, fontSize: 13, fontWeight: "700" },
  empty: { alignItems: "center", borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, borderRadius: 18, backgroundColor: colors.surface, padding: 24 },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "700", marginBottom: 6 },
});
