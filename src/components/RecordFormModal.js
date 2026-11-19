import { useState } from "react";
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
import DateTimePicker from "@react-native-community/datetimepicker";
import ActionButton from "./ActionButton";
import colors from "../theme/colors";

export default function RecordFormModal({
  title,
  initialValues,
  fields,
  onClose,
  onSave,
  saving = false,
  error = "",
}) {
  const [values, setValues] = useState(() => ({ ...initialValues }));
  const [pickerField, setPickerField] = useState(null);

  function setValue(key, value) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function openPicker(field) {
    setPickerField(field);
  }

  function pickerValue(field) {
    if (field.type === "time") {
      const [hours, minutes] = (values[field.key] || "09:00").split(":").map(Number);
      const date = new Date();
      date.setHours(hours || 0, minutes || 0, 0, 0);
      return date;
    }
    const value = values[field.key];
    return value ? new Date(`${value}T12:00:00`) : new Date();
  }

  function handlePickerChange(event, selectedDate) {
    if (Platform.OS === "android") setPickerField(null);
    if (!selectedDate || event.type === "dismissed") return;
    const field = pickerField;
    if (field.type === "time") {
      setValue(field.key, `${String(selectedDate.getHours()).padStart(2, "0")}:${String(selectedDate.getMinutes()).padStart(2, "0")}`);
    } else {
      setValue(field.key, `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, "0")}-${String(selectedDate.getDate()).padStart(2, "0")}`);
    }
    if (Platform.OS === "ios") setPickerField(null);
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close form" />
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>{title}</Text>
            {fields.map((field) => (
              <View key={field.key} style={styles.field}>
                <Text style={styles.label}>{field.label}</Text>
                {field.type === "choice" ? (
                  <View style={styles.choices}>
                    {field.options.map((option) => (
                      <Pressable
                        key={option}
                        onPress={() => setValue(field.key, option)}
                        style={[
                          styles.choice,
                          values[field.key] === option && styles.selectedChoice,
                        ]}
                      >
                        <Text style={[
                          styles.choiceText,
                          values[field.key] === option && styles.selectedChoiceText,
                        ]}>{option}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : field.type === "multiChoice" ? (
                  <>
                    <View style={styles.choices}>
                      {field.options.map((option) => {
                        const selected = (values[field.key] || []).includes(option.value);
                        return (
                          <Pressable
                            key={option.value}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: selected }}
                            onPress={() => setValue(
                              field.key,
                              selected
                                ? values[field.key].filter((value) => value !== option.value)
                                : [...(values[field.key] || []), option.value],
                            )}
                            style={[styles.choice, selected && styles.selectedChoice]}
                          >
                            <Text style={[styles.choiceText, selected && styles.selectedChoiceText]}>
                              {option.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {field.hint ? <Text style={styles.hint}>{field.hint}</Text> : null}
                  </>
                ) : field.type === "date" || field.type === "time" ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => openPicker(field)}
                      style={styles.input}
                    >
                      <Text style={values[field.key] ? styles.inputText : styles.placeholder}>
                        {values[field.key] || field.placeholder || `Select ${field.label.toLowerCase()}`}
                      </Text>
                    </Pressable>
                    {pickerField?.key === field.key ? (
                      <DateTimePicker
                        value={pickerValue(field)}
                        mode={field.type}
                        display={Platform.OS === "ios" ? "spinner" : "default"}
                        onChange={handlePickerChange}
                        minimumDate={field.minimumDate}
                      />
                    ) : null}
                  </>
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
  sheet: { maxHeight: "90%", backgroundColor: colors.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, paddingBottom: 30 },
  title: { color: colors.text, fontSize: 21, fontWeight: "800", marginBottom: 20 },
  field: { marginBottom: 16 },
  label: { color: colors.text, fontSize: 13, fontWeight: "700", marginBottom: 8 },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: "#fff", color: colors.text, fontSize: 14, paddingHorizontal: 13, justifyContent: "center" },
  inputText: { color: colors.text, fontSize: 14 },
  placeholder: { color: "#a1a4b6", fontSize: 14 },
  multiline: { minHeight: 100, paddingTop: 12, textAlignVertical: "top" },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff", borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12 },
  selectedChoice: { borderColor: colors.primary, backgroundColor: "#f0efff" },
  choiceText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  selectedChoiceText: { color: colors.primaryDark },
  hint: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 8 },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 12, padding: 12, fontSize: 13, lineHeight: 19, marginBottom: 12 },
  actions: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  actionSpacer: { width: 10 },
});
