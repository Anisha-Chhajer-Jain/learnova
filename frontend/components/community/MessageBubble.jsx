import React from "react";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";

export default function MessageBubble({ message, onDelete }) {
  const { id, senderName, text, timestamp, isMine, attachment } = message;

  return (
    <View style={[styles.wrapper, isMine ? styles.myWrapper : styles.theirWrapper]}>
      {!isMine ? (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {senderName ? senderName.charAt(0).toUpperCase() : "?"}
          </Text>
        </View>
      ) : null}

      <View style={[styles.bubble, isMine ? styles.myBubble : styles.theirBubble]}>
        {!isMine ? <Text style={styles.sender}>{senderName}</Text> : null}

        {attachment ? (
          <View style={styles.attachmentBox}>
            <FontAwesome5
              name={attachment.type === "image" ? "image" : "file-pdf"}
              size={14}
              color={isMine ? "#fff" : colors.primary}
            />
            <Text
              style={[
                styles.attachmentName,
                isMine ? styles.myAttachmentName : styles.theirAttachmentName,
              ]}
              numberOfLines={1}
            >
              {attachment.name || "Attachment"}
            </Text>
          </View>
        ) : null}

        <Text style={[styles.text, isMine ? styles.myText : styles.theirText]}>
          {text}
        </Text>

        <View style={styles.footerRow}>
          <Text style={[styles.time, isMine ? styles.myTime : styles.theirTime]}>
            {timestamp}
          </Text>
          {isMine && onDelete ? (
            <Pressable
              onPress={() => onDelete(id)}
              hitSlop={6}
              style={styles.deleteBtn}
              accessibilityLabel="Delete message"
            >
              <FontAwesome5 name="trash-alt" size={10} color="rgba(255,255,255,0.7)" />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: "row",
    marginVertical: 4,
    paddingHorizontal: spacing.sm,
    alignItems: "flex-end",
  },
  myWrapper: {
    justifyContent: "flex-end",
  },
  theirWrapper: {
    justifyContent: "flex-start",
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 6,
    marginBottom: 4,
  },
  avatarText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  bubble: {
    maxWidth: "78%",
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  myBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 2,
  },
  theirBubble: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 2,
  },
  sender: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
    marginBottom: 3,
  },
  attachmentBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.06)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.sm,
    marginBottom: 6,
  },
  attachmentName: {
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  myAttachmentName: {
    color: "#fff",
  },
  theirAttachmentName: {
    color: colors.text,
  },
  text: {
    fontSize: 14,
    lineHeight: 19,
  },
  myText: {
    color: "#fff",
  },
  theirText: {
    color: colors.text,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
    marginTop: 4,
  },
  time: {
    fontSize: 10,
  },
  myTime: {
    color: "rgba(255,255,255,0.75)",
  },
  theirTime: {
    color: colors.muted,
  },
  deleteBtn: {
    padding: 2,
  },
});
