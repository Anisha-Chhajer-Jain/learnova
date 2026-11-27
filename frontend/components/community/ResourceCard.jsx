import React from "react";
import { StyleSheet, Text, View, Pressable, Linking } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import Card from "../common/Card";

export default function ResourceCard({ resource, onDownload }) {
  const { title, type = "pdf", size, uploadedBy, date, downloads = 0, link } = resource;

  const getIcon = () => {
    switch (type) {
      case "pdf":
        return { name: "file-pdf", color: colors.danger, bg: colors.dangerLight };
      case "image":
        return { name: "file-image", color: colors.secondary, bg: colors.secondaryLight };
      case "link":
        return { name: "link", color: colors.primary, bg: colors.primaryLight };
      default:
        return { name: "file-alt", color: colors.success, bg: colors.successLight };
    }
  };

  const iconInfo = getIcon();

  const handleOpen = () => {
    if (onDownload) {
      onDownload(resource);
    } else if (link) {
      Linking.openURL(link).catch(() => {});
    }
  };

  return (
    <Card elevation="sm" style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.iconBox, { backgroundColor: iconInfo.bg }]}>
          <FontAwesome5 name={iconInfo.name} size={20} color={iconInfo.color} />
        </View>

        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>{type.toUpperCase()}</Text>
            {size ? (
              <>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.metaText}>{size}</Text>
              </>
            ) : null}
            <Text style={styles.dot}>•</Text>
            <Text style={styles.metaText}>By {uploadedBy}</Text>
          </View>
          <Text style={styles.dateText}>{date}</Text>
        </View>

        <Pressable
          onPress={handleOpen}
          style={styles.actionBtn}
          accessibilityLabel="Download or view resource"
        >
          <FontAwesome5
            name={type === "link" ? "external-link-alt" : "download"}
            size={14}
            color={colors.primary}
          />
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: "500",
  },
  dot: {
    fontSize: 11,
    color: colors.muted,
  },
  dateText: {
    fontSize: 10,
    color: colors.muted,
    marginTop: 2,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
});
