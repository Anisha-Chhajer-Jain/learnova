import React from "react";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import useResponsive from "../hooks/useResponsive";
import colors, { radius, spacing } from "../constants/theme";

export default function ScreenHeader({
  eyebrow,
  title,
  description,
  action,
  showBack = false,
  onBack,
  showSearch = false,
  onSearch,
  showNotification = false,
  notificationCount = 0,
  onNotification,
}) {
  const router = useRouter();
  const { scale, isSmallPhone } = useResponsive();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  const handleNotification = () => {
    if (onNotification) {
      onNotification();
    } else {
      router.push("/notifications");
    }
  };

  return (
    <View style={[styles.container, isSmallPhone && styles.containerCompact]}>
      <View style={styles.leftRow}>
        {showBack ? (
          <Pressable
            onPress={handleBack}
            style={styles.iconBtn}
            hitSlop={8}
            accessibilityLabel="Go back"
          >
            <FontAwesome5 name="arrow-left" size={16} color={colors.text} />
          </Pressable>
        ) : null}

        <View style={styles.copy}>
          {eyebrow ? (
            <Text style={[styles.eyebrow, { fontSize: scale(10) }]}>
              {eyebrow.toUpperCase()}
            </Text>
          ) : null}
          <Text style={[styles.title, { fontSize: scale(24) }]}>{title}</Text>
          {description ? (
            <Text style={[styles.description, { fontSize: scale(13) }]}>
              {description}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.rightActions}>
        {showSearch ? (
          <Pressable
            onPress={onSearch}
            style={styles.iconBtn}
            accessibilityLabel="Search"
          >
            <FontAwesome5 name="search" size={16} color={colors.textSecondary} />
          </Pressable>
        ) : null}

        {showNotification ? (
          <Pressable
            onPress={handleNotification}
            style={styles.iconBtn}
            accessibilityLabel="Notifications"
          >
            <FontAwesome5 name="bell" size={16} color={colors.textSecondary} />
            {notificationCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {notificationCount > 9 ? "9+" : notificationCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}

        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 20,
  },
  containerCompact: {
    flexWrap: "wrap",
    alignItems: "center",
    marginBottom: 16,
  },
  leftRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  copy: {
    flex: 1,
    minWidth: 160,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.6,
    marginBottom: 4,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "800",
  },
  description: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: colors.danger,
    borderRadius: radius.full,
    minWidth: 17,
    height: 17,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "800",
  },
});
