import React from 'react';
import { View, ActivityIndicator, StyleSheet, Modal, Text } from 'react-native';
import colors from '../../theme/colors';

export default function LoadingOverlay({ visible, message }) {
  if (!visible) return null;
  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={styles.backdrop}>
        <View style={styles.container}>
          <ActivityIndicator size="large" color={colors.primary} />
          {message && <View style={styles.msg}><Text style={styles.msgText}>{message}</Text></View>}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
  container: { backgroundColor: '#fff', padding: 24, borderRadius: 12, alignItems: 'center' },
  msg: { marginTop: 12 },
  msgText: { color: '#333' },
});
