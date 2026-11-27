import React from "react";
import { StyleSheet, View, Pressable, Platform } from "react-native";
import colors, { radius, shadows, spacing } from "../../constants/theme";

export default function Card({
  children,
  onPress,
  style,
  contentStyle,
  elevation = "sm",
  variant = "default", // default | outlined | tinted
  tintColor,
  activeOpacity = 0.85,
}) {
  const isPressable = typeof onPress === "function";

  const cardStyle = [
    styles.base,
    elevation === "sm" && shadows.sm,
    elevation === "md" && shadows.md,
    elevation === "lg" && shadows.lg,
    variant === "outlined" && styles.outlined,
    variant === "tinted" && {
      backgroundColor: tintColor || colors.primaryLight,
      borderColor: "transparent",
    },
    style,
  ];

  if (isPressable) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
        accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      >
        <View style={[styles.inner, contentStyle]}>{children}</View>
      </Pressable>
    );
  }

  return (
    <View style={cardStyle}>
      <View style={[styles.inner, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: "hidden",
  },
  inner: {
    padding: spacing.md,
  },
  outlined: {
    borderColor: colors.border,
    backgroundColor: "transparent",
    shadowOpacity: 0,
    elevation: 0,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
});
