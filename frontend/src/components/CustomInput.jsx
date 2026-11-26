import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import colors from '../../theme/colors';

export default function CustomInput({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  error,
  keyboardType = 'default',
  autoCapitalize = 'none',
  maxLength,
}) {
  const [hide, setHide] = useState(secureTextEntry);

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.inputWrapper, error && styles.errorBorder]}>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={hide}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          maxLength={maxLength}
        />
        {secureTextEntry && (
          <Pressable onPress={() => setHide(!hide)} style={styles.iconBtn} accessibilityLabel="Toggle password visibility">
            <MaterialIcons name={hide ? 'visibility-off' : 'visibility'} size={20} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', marginBottom: 12 },
  label: { marginBottom: 4, color: colors.text, fontSize: 13 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
  },
  input: { flex: 1, height: 44, color: colors.text },
  iconBtn: { padding: 4 },
  errorBorder: { borderColor: '#b00020' },
  error: { marginTop: 4, color: '#b00020', fontSize: 12 },
});
