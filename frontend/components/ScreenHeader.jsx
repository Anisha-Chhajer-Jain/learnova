import React from "react";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import useResponsive from "../hooks/useResponsive";
import colors, { radius, spacing } from "../constants/theme";
import { useDrawer } from "../context/DrawerContext";

export default function ScreenHeader({
  eyebrow,
  title,
  description,
  action,
  showBack = false,
  onBack,
  showMenu = undefined, // if undefined, shows menu when !showBack
  onMenu,
  showSearch = false,
  onSearch,
  showNotification = false,
  notificationCount = 0,
  onNotification,
}) {
  const router = useRouter();
  const { scale, isSmallPhone } = useResponsive();
  const { openDrawer } = useDrawer();

  // If showMenu is not explicitly provided, show hamburger when not showing back button
  const shouldShowMenu = showMenu !== undefined ? showMenu : !showBack;

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  const handleMenu = () => {
    if (onMenu) {
      onMenu();
    } else {
      openDrawer();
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
        {/* Top-Left Hamburger Menu or Back Navigation */}
        {showBack ? (
          <Pressable
            onPress={handleBack}
            style={({ pressed }) => [styles.navBtn, pressed && styles.btnPressed]}
            hitSlop={10}
            accessibilityLabel="Go back"
          >
            <FontAwesome5 name="arrow-left" size={16} color={colors.text || "#0f172a"} />
          </Pressable>
        ) : shouldShowMenu ? (
          <Pressable
            onPress={handleMenu}
            style={({ pressed }) => [styles.navBtn, styles.menuBtn, pressed && styles.btnPressed]}
            hitSlop={10}
            accessibilityLabel="Open navigation menu"
          >
            <FontAwesome5 name="bars" size={17} color={colors.primary || "#4f46e5"} />
          </Pressable>
        ) : null}

        <View style={styles.copy}>
          {eyebrow ? (
            <Text style={[styles.eyebrow, { fontSize: scale(10) }]}>
              {eyebrow.toUpperCase()}
            </Text>
          ) : null}
          <Text style={[styles.title, { fontSize: scale(22) }]} numberOfLines={1}>
            {title}
          </Text>
          {description ? (
            <Text style={[styles.description, { fontSize: scale(12) }]} numberOfLines={2}>
              {description}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.rightActions}>
        {showSearch ? (
          <Pressable
            onPress={onSearch}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed]}
            accessibilityLabel="Search"
            hitSlop={6}
          >
            <FontAwesome5 name="search" size={15} color={colors.textSecondary || "#64748b"} />
          </Pressable>
        ) : null}

        {showNotification ? (
          <Pressable
            onPress={handleNotification}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed]}
            accessibilityLabel="Notifications"
            hitSlop={6}
          >
            <FontAwesome5 name="bell" size={15} color={colors.textSecondary || "#64748b"} />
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
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
    paddingVertical: 4,
  },
  containerCompact: {
    marginBottom: 12,
  },
  leftRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  navBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.surface || "#ffffff",
    borderWidth: 1,
    borderColor: colors.border || "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  menuBtn: {
    backgroundColor: "#f5f3ff",
    borderColor: "#e0e7ff",
  },
  btnPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },
  copy: {
    flex: 1,
    minWidth: 140,
    justifyContent: "center",
  },
  eyebrow: {
    color: colors.primary || "#4f46e5",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  title: {
    color: colors.text || "#0f172a",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  description: {
    color: colors.muted || "#64748b",
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.surface || "#ffffff",
    borderWidth: 1,
    borderColor: colors.border || "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    backgroundColor: colors.danger || "#ef4444",
    borderRadius: radius.full || 99,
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
