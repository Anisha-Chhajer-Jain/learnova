import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";

export default function ProgressCalendar({
  totalDays = 7,
  completedDays = [],
  currentDay = 1,
}) {
  const daysArray = Array.from({ length: totalDays }, (_, i) => i + 1);

  const getDayState = (dayNum) => {
    if (completedDays.includes(dayNum)) return "completed";
    if (dayNum === currentDay) return "today";
    if (dayNum < currentDay) return "missed";
    return "upcoming";
  };

  return (
    <View style={styles.container}>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.success }]} />
          <Text style={styles.legendText}>Completed</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.primary }]} />
          <Text style={styles.legendText}>Today</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.border }]} />
          <Text style={styles.legendText}>Upcoming</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {daysArray.map((day) => {
          const state = getDayState(day);

          return (
            <View
              key={day}
              style={[
                styles.dayBox,
                state === "completed" && styles.boxCompleted,
                state === "today" && styles.boxToday,
                state === "upcoming" && styles.boxUpcoming,
                state === "missed" && styles.boxMissed,
              ]}
            >
              <Text
                style={[
                  styles.dayLabel,
                  state === "completed" && styles.textCompleted,
                  state === "today" && styles.textToday,
                  state === "upcoming" && styles.textUpcoming,
                ]}
              >
                Day {day}
              </Text>

              {state === "completed" ? (
                <FontAwesome5 name="check" size={11} color="#fff" style={{ marginTop: 2 }} />
              ) : state === "today" ? (
                <FontAwesome5 name="fire" size={11} color="#fff" style={{ marginTop: 2 }} />
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    marginBottom: spacing.md,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
  legendText: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: "600",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "flex-start",
  },
  dayBox: {
    width: "22%",
    aspectRatio: 1.1,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  boxCompleted: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  boxToday: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  boxUpcoming: {
    backgroundColor: colors.background,
    borderColor: colors.border,
  },
  boxMissed: {
    backgroundColor: colors.dangerLight,
    borderColor: colors.danger,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
  textCompleted: {
    color: "#fff",
  },
  textToday: {
    color: "#fff",
  },
  textUpcoming: {
    color: colors.muted,
  },
});
