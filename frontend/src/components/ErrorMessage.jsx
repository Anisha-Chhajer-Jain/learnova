import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import colors from '../../theme/colors';

export default function ErrorMessage({ message, onRetry }) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{message}</Text>
      {onRetry && (
        <Pressable onPress={onRetry} style={styles.retryBtn} accessibilityRole="button">
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#fdecea', padding: 12, borderRadius: 8, marginVertical: 8 },
  text: { color: '#b00020', marginBottom: 4 },
  retryBtn: { marginTop: 4 },
  retryText: { color: colors.primary, fontWeight: '600' },
});
