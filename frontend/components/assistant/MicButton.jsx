import React, { useEffect, useRef } from "react";
import { StyleSheet, View, Pressable, Animated } from "react-native";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius } from "../../constants/theme";

export default function MicButton({
  state = "idle", // idle | listening | processing
  onPress,
}) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (state === "listening") {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.25,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [state]);

  const isListening = state === "listening";
  const isProcessing = state === "processing";

  return (
    <View style={styles.container}>
      {/* Outer Pulse Ring */}
      {isListening ? (
        <Animated.View
          style={[
            styles.pulseRing,
            {
              transform: [{ scale: pulseAnim }],
              opacity: pulseAnim.interpolate({
                inputRange: [1, 1.25],
                outputRange: [0.6, 0],
              }),
            },
          ]}
        />
      ) : null}

      <Pressable
        onPress={onPress}
        style={[
          styles.button,
          isListening && styles.buttonListening,
          isProcessing && styles.buttonProcessing,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Microphone voice action"
      >
        <FontAwesome5
          name={isListening ? "stop" : isProcessing ? "circle-notch" : "microphone"}
          size={32}
          color="#fff"
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 140,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  pulseRing: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary,
  },
  button: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  buttonListening: {
    backgroundColor: colors.danger,
    shadowColor: colors.danger,
  },
  buttonProcessing: {
    backgroundColor: colors.warning,
  },
});
