import React from "react";
import { StyleSheet, Text, View } from "react-native";
import useResponsive from "../hooks/useResponsive";
import colors from "../constants/theme";

export default function ScreenHeader({ eyebrow, title, description, action }) {
  const { scale, isSmallPhone } = useResponsive();
  return (
    <View style={[styles.row, isSmallPhone && styles.rowCompact]}>
      <View style={styles.copy}>
        {eyebrow ? <Text style={[styles.eyebrow, { fontSize: scale(10) }]}>{eyebrow.toUpperCase()}</Text> : null}
        <Text style={[styles.title, { fontSize: scale(26) }]}>{title}</Text>
        {description ? <Text style={[styles.description, { fontSize: scale(13) }]}>{description}</Text> : null}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12, marginBottom: 22 },
  rowCompact: { flexWrap: "wrap", alignItems: "center", marginBottom: 18 },
  copy: { flex: 1, minWidth: 180 },
  eyebrow: { color: colors.primary || "#4f46e5", fontSize: 10, fontWeight: "800", letterSpacing: 1.6, marginBottom: 7 },
  title: { color: colors.text || "#1a1a2e", fontSize: 27, fontWeight: "800" },
  description: { color: colors.muted || "#666", fontSize: 13, lineHeight: 19, marginTop: 6 },
});
