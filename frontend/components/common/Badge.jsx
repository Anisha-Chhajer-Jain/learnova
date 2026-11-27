import React from "react";
import { StyleSheet, Text, View } from "react-native";
import colors, { radius, spacing } from "../../constants/theme";

export default function Badge({
  label,
  icon,
  variant = "primary", // primary | success | warning | danger | muted
  size = "md", // sm | md
  style,
}) {
  const getColors = () => {
    switch (variant) {
      case "success":
        return { bg: colors.successLight, text: colors.success };
      case "warning":
        return { bg: colors.warningLight, text: colors.warning };
      case "danger":
        return { bg: colors.dangerLight, text: colors.danger };
      case "muted":
        return { bg: colors.background, text: colors.muted };
      default:
        return { bg: colors.primaryLight, text: colors.primary };
    }
  };

  const scheme = getColors();

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: scheme.bg },
        size === "sm" && styles.badgeSm,
        style,
      ]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <Text
        style={[
          styles.label,
          { color: scheme.text },
          size === "sm" && styles.labelSm,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    alignSelf: "flex-start",
  },
  badgeSm: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
  },
  icon: {
    marginRight: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
  },
  labelSm: {
    fontSize: 10,
    fontWeight: "600",
  },
});
