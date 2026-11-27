import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import colors, { radius, spacing } from "../../constants/theme";
import useResponsive from "../../hooks/useResponsive";
import ScreenHeader from "../../components/ScreenHeader";
import AudioPlayer from "../../components/tts/AudioPlayer";

export default function TextToSpeechScreen() {
  const params = useLocalSearchParams();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const title = params.title || "Operating Systems: Process Synchronization";
  const subject = params.subject || "Computer Science";
  const content =
    params.content ||
    `Process synchronization is the task of coordinating the execution of processes in a way that no two processes can have access to the same shared data and resources simultaneously.

Critical Section Problem:
A critical section is a piece of code that accesses shared variables or resources. To prevent race conditions, the following three requirements must be met:
1. Mutual Exclusion: If process Pi is executing in its critical section, no other processes can execute in their critical sections.
2. Progress: If no process is executing in its critical section and there exist some processes that wish to enter, only those processes not in their remainder sections can participate in the decision.
3. Bounded Waiting: There must be a bound or limit on the number of times that other processes are allowed to enter their critical sections after a process has made a request to enter.

Semaphores:
A semaphore is a synchronization tool introduced by Edsger Dijkstra. An integer variable that, apart from initialization, is accessed only through two standard atomic operations: wait() and signal().`;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingHorizontal: horizontalPadding },
          centeredContainer,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="Listen & Read"
          title="Audio Notes Player"
          description="Listen to your summaries and notes on the go."
          showBack
        />

        {/* Floating Top Audio Player */}
        <AudioPlayer
          title={title}
          subject={subject}
          text={content}
        />

        {/* Scrollable Reading Text */}
        <View style={styles.readingCard}>
          <Text style={styles.readingHeading}>TRANSCRIPT & STUDY NOTES</Text>
          <Text style={styles.readingText}>{content}</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  readingCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.md,
  },
  readingHeading: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.muted,
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  readingText: {
    fontSize: 15,
    lineHeight: 24,
    color: colors.text,
  },
});
