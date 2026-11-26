import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import useResponsive from "../hooks/useResponsive";

export default function FocusCircularTimer({
  timeText,
  progress = 0,
  statusLabel = "FOCUSING",
  subLabel = "",
  isBreak = false,
  isRunning = false,
}) {
  const { timerSize, scale } = useResponsive();
  const borderWidth = Math.max(9, Math.round(timerSize * 0.048));
  const innerSize = timerSize - borderWidth * 2 - 12;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isRunning) {
      pulseAnim.setValue(1);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.035,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isRunning, pulseAnim]);

  const clamped = Math.min(1, Math.max(0, progress));
  const degrees = clamped * 360;
  const rightRotation = degrees <= 180 ? degrees - 135 : 45;
  const leftRotation = degrees > 180 ? degrees - 180 - 135 : -135;

  const accentColor = isBreak ? "#34d399" : "#8b7bff";
  const glowColor = isBreak ? "rgba(52, 211, 153, 0.14)" : "rgba(139, 123, 255, 0.18)";

  return (
    <View style={styles.wrapper}>
      <Animated.View
        style={[
          styles.outerGlow,
          {
            width: timerSize + 28,
            height: timerSize + 28,
            borderRadius: (timerSize + 28) / 2,
            backgroundColor: glowColor,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />
      <View style={[styles.ringContainer, { width: timerSize, height: timerSize }]}>
        {/* Base track */}
        <View
          style={[
            styles.trackRing,
            {
              width: timerSize,
              height: timerSize,
              borderRadius: timerSize / 2,
              borderWidth,
            },
          ]}
        />

        {/* Right half progress */}
        <View style={[styles.rightHalfClip, { width: timerSize / 2, height: timerSize }]}>
          <View
            style={[
              styles.halfCircleRight,
              {
                width: timerSize,
                height: timerSize,
                borderRadius: timerSize / 2,
                borderWidth,
                borderTopColor: accentColor,
                borderRightColor: accentColor,
                transform: [{ rotate: `${rightRotation}deg` }],
              },
            ]}
          />
        </View>

        {/* Left half progress */}
        {degrees > 180 ? (
          <View style={[styles.leftHalfClip, { width: timerSize / 2, height: timerSize }]}>
            <View
              style={[
                styles.halfCircleLeft,
                {
                  width: timerSize,
                  height: timerSize,
                  borderRadius: timerSize / 2,
                  borderWidth,
                  borderBottomColor: accentColor,
                  borderLeftColor: accentColor,
                  transform: [{ rotate: `${leftRotation}deg` }],
                },
              ]}
            />
          </View>
        ) : null}

        {/* Inner face */}
        <View
          style={[
            styles.innerCircle,
            {
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
            },
          ]}
        >
          <Text style={[styles.statusLabel, isBreak && styles.breakStatusLabel]}>
            {statusLabel}
          </Text>
          <Text style={[styles.timerText, { fontSize: Math.round(timerSize * 0.19) }]}>
            {timeText}
          </Text>
          {subLabel ? (
            <Text style={[styles.subLabel, { fontSize: scale(12) }]}>{subLabel}</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 14,
  },
  outerGlow: {
    position: "absolute",
  },
  ringContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  trackRing: {
    position: "absolute",
    borderColor: "rgba(167, 139, 250, 0.16)",
  },
  rightHalfClip: {
    position: "absolute",
    right: 0,
    overflow: "hidden",
  },
  halfCircleRight: {
    position: "absolute",
    right: 0,
    borderColor: "transparent",
  },
  leftHalfClip: {
    position: "absolute",
    left: 0,
    overflow: "hidden",
  },
  halfCircleLeft: {
    position: "absolute",
    left: 0,
    borderColor: "transparent",
  },
  innerCircle: {
    backgroundColor: "#14102b",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  statusLabel: {
    color: "#c4b5fd",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 8,
  },
  breakStatusLabel: {
    color: "#6ee7b7",
  },
  timerText: {
    color: "#ffffff",
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  subLabel: {
    color: "#a5a0c8",
    fontWeight: "600",
    marginTop: 8,
  },
});
