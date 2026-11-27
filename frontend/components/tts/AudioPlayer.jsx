import React, { useState, useEffect } from "react";
import { StyleSheet, Text, View, Pressable } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import Card from "../common/Card";
import Waveform from "../assistant/Waveform";
import ttsService from "../../services/ttsService";

const SPEEDS = [0.75, 1.0, 1.25, 1.5, 2.0];

export default function AudioPlayer({
  title = "Study Material",
  subject = "Lecture Notes",
  text = "",
  onClose,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1.0);

  useEffect(() => {
    return () => {
      ttsService.stop();
    };
  }, []);

  const handlePlayPause = () => {
    if (isPlaying) {
      ttsService.stop();
      setIsPlaying(false);
    } else {
      ttsService.speak(text, {
        rate: speed,
        onStart: () => setIsPlaying(true),
        onDone: () => setIsPlaying(false),
      });
    }
  };

  const handleSpeedChange = (newSpeed) => {
    setSpeed(newSpeed);
    if (isPlaying) {
      ttsService.stop();
      ttsService.speak(text, {
        rate: newSpeed,
        onStart: () => setIsPlaying(true),
        onDone: () => setIsPlaying(false),
      });
    }
  };

  const handleStop = () => {
    ttsService.stop();
    setIsPlaying(false);
  };

  return (
    <Card elevation="md" style={styles.card}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.subjectText}>{subject.toUpperCase()}</Text>
          <Text style={styles.titleText} numberOfLines={1}>
            {title}
          </Text>
        </View>

        {onClose ? (
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={6}>
            <FontAwesome5 name="times" size={14} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {/* Waveform Visualization */}
      <View style={styles.waveformWrap}>
        <Waveform active={isPlaying} count={16} />
      </View>

      {/* Controls */}
      <View style={styles.controlsRow}>
        <Pressable onPress={handleStop} style={styles.secBtn}>
          <FontAwesome5 name="stop" size={14} color={colors.muted} />
        </Pressable>

        <Pressable onPress={handlePlayPause} style={styles.mainPlayBtn}>
          <FontAwesome5
            name={isPlaying ? "pause" : "play"}
            size={18}
            color="#fff"
            style={!isPlaying && { marginLeft: 2 }}
          />
        </Pressable>

        {/* Speed Selector */}
        <View style={styles.speedRow}>
          {SPEEDS.map((s) => {
            const active = speed === s;
            return (
              <Pressable
                key={s}
                onPress={() => handleSpeedChange(s)}
                style={[styles.speedChip, active && styles.speedChipActive]}
              >
                <Text
                  style={[styles.speedText, active && styles.speedTextActive]}
                >
                  {s}x
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  subjectText: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: 1.2,
  },
  titleText: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
    marginTop: 2,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  waveformWrap: {
    marginVertical: spacing.xs,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  mainPlayBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  secBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  speedRow: {
    flexDirection: "row",
    gap: 4,
  },
  speedChip: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  speedChipActive: {
    backgroundColor: colors.primaryLight,
  },
  speedText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.muted,
  },
  speedTextActive: {
    color: colors.primary,
  },
});
