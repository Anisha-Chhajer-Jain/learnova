import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import ActionButton from "./ActionButton";
import useResponsive from "../hooks/useResponsive";
import colors from "../constants/theme";

export default function RecordFormModal({
  title,
  initialValues = {},
  fields = [],
  onClose,
  onSave,
  saving = false,
  error = "",
}) {
  const { isWide, modalMaxWidth } = useResponsive();
  const [values, setValues] = useState(() => ({ ...initialValues }));

  function setValue(key, value) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.backdrop, isWide && styles.backdropWide]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close form" />
        <View style={[styles.sheet, isWide && { maxWidth: modalMaxWidth, borderRadius: 24, width: "92%" }]}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>{title}</Text>
            {fields.map((field) => (
              <View key={field.key} style={styles.field}>
                <Text style={styles.label}>{field.label}</Text>
                {field.type === "choice" ? (
                  <View style={styles.choices}>
                    {(field.options || []).map((option) => (
                      <Pressable
                        key={option}
                        onPress={() => setValue(field.key, option)}
                        style={[
                          styles.choice,
                          values[field.key] === option && styles.selectedChoice,
                        ]}
                      >
                        <Text
                          style={[
                            styles.choiceText,
                            values[field.key] === option && styles.selectedChoiceText,
                          ]}
                        >
                          {option}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <TextInput
                    accessibilityLabel={field.label}
                    value={values[field.key] ?? ""}
                    onChangeText={(text) => setValue(field.key, text)}
                    placeholder={field.placeholder}
                    placeholderTextColor="#a1a4b6"
                    maxLength={field.maxLength}
                    multiline={field.multiline}
                    keyboardType={field.keyboardType}
                    secureTextEntry={field.secureTextEntry}
                    style={[styles.input, field.multiline && styles.multiline]}
                  />
                )}
              </View>
            ))}
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            <View style={styles.actions}>
              <ActionButton title="Cancel" secondary onPress={onClose} disabled={saving} />
              <View style={styles.actionSpacer} />
              <ActionButton title="Save" onPress={() => onSave(values)} loading={saving} />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(25, 27, 55, 0.38)" },
  backdropWide: { justifyContent: "center", alignItems: "center", padding: 20 },
  sheet: { maxHeight: "90%", backgroundColor: colors.surface || "#fff", borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, paddingBottom: 30 },
  title: { color: colors.text || "#1a1a2e", fontSize: 21, fontWeight: "800", marginBottom: 20 },
  field: { marginBottom: 16 },
  label: { color: colors.text || "#1a1a2e", fontSize: 13, fontWeight: "700", marginBottom: 8 },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border || "#e0e0e0", borderRadius: 13, backgroundColor: "#fff", color: colors.text || "#1a1a2e", fontSize: 14, paddingHorizontal: 13, justifyContent: "center" },
  multiline: { minHeight: 100, paddingTop: 12, textAlignVertical: "top" },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { borderWidth: 1, borderColor: colors.border || "#e0e0e0", backgroundColor: "#fff", borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12 },
  selectedChoice: { borderColor: colors.primary || "#4f46e5", backgroundColor: "#f0efff" },
  choiceText: { color: colors.muted || "#666", fontSize: 12, fontWeight: "600" },
  selectedChoiceText: { color: colors.primaryDark || "#2d2580" },
  error: { color: colors.danger || "#d9383a", backgroundColor: "#fff1f3", borderRadius: 12, padding: 12, fontSize: 13, lineHeight: 19, marginBottom: 12 },
  actions: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  actionSpacer: { width: 10 },
});
