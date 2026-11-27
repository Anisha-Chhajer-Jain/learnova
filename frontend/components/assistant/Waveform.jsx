import React, { useEffect, useRef } from "react";
import { StyleSheet, View, Animated } from "react-native";
import colors, { radius } from "../../constants/theme";

export default function Waveform({ active = false, count = 12 }) {
  const animatedValues = useRef(
    Array.from({ length: count }, () => new Animated.Value(6))
  ).current;

  useEffect(() => {
    if (!active) {
      animatedValues.forEach((val) => {
        Animated.timing(val, {
          toValue: 6,
          duration: 200,
          useNativeDriver: false,
        }).start();
      });
      return;
    }

    const animations = animatedValues.map((val, i) => {
      const minHeight = 6;
      const maxHeight = 28 + (i % 3) * 10;
      const duration = 250 + (i % 4) * 80;

      return Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: maxHeight,
            duration,
            useNativeDriver: false,
          }),
          Animated.timing(val, {
            toValue: minHeight,
            duration,
            useNativeDriver: false,
          }),
        ])
      );
    });

    Animated.stagger(60, animations).start();

    return () => {
      animations.forEach((anim) => anim.stop());
    };
  }, [active]);

  return (
    <View style={styles.container}>
      {animatedValues.map((heightVal, idx) => (
        <Animated.View
          key={idx}
          style={[
            styles.bar,
            {
              height: heightVal,
              backgroundColor: active ? colors.primary : colors.muted,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    height: 48,
  },
  bar: {
    width: 4,
    borderRadius: radius.full,
  },
});
