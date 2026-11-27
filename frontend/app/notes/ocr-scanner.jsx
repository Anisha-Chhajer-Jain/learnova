import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import CustomButton from '../../src/components/CustomButton';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function OcrScannerScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer } = useResponsive();

  const [imageUri, setImageUri] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleCapture = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera permission is required to photograph notes.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 0.8,
        allowsEditing: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        processImage(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Camera Error', 'Could not access device camera.');
    }
  };

  const handlePickGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      processImage(result.assets[0].uri);
    }
  };

  const processImage = (uri) => {
    setImageUri(uri);
    setScanning(true);
    // Optical Character Recognition (OCR) extraction simulation
    setTimeout(() => {
      setExtractedText(
        `OCR Extracted Notes:\n• Dynamic Programming utilizes overlapping subproblems and optimal substructure.\n• Memoization uses top-down caching.\n• Tabulation builds bottom-up table solutions.`
      );
      setScanning(false);
    }, 1200);
  };

  const handleSaveNote = async () => {
    if (!extractedText.trim()) return;
    setSaving(true);
    try {
      await api.post('/notes', {
        title: 'OCR Scanned Note',
        content: extractedText,
        subject: 'Computer Science',
        userId: user?.id || user?._id || 'workspace',
      });
      Alert.alert('Saved!', 'Scanned note saved to your Notebook.', [
        { text: 'View in Notes', onPress: () => router.push('/notes') },
        { text: 'OK' },
      ]);
    } catch {
      Alert.alert('Error', 'Could not save scanned note.');
    } finally {
      setSaving(false);
    }
  };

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
          eyebrow="Vision OCR"
          title="Image-to-Text Scanner"
          description="Photograph textbook pages or whiteboard notes to extract editable text."
          showBack
        />

        {/* Capture Controls */}
        <Card elevation="sm" style={styles.card}>
          <View style={styles.btnRow}>
            <Pressable onPress={handleCapture} style={styles.actionBtn}>
              <FontAwesome5 name="camera" size={20} color={colors.primary} />
              <Text style={styles.actionBtnText}>Take Photo</Text>
            </Pressable>

            <Pressable onPress={handlePickGallery} style={styles.actionBtn}>
              <FontAwesome5 name="images" size={20} color={colors.secondary} />
              <Text style={styles.actionBtnText}>Choose from Gallery</Text>
            </Pressable>
          </View>

          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
          ) : null}
        </Card>

        {/* Extracted Text */}
        {extractedText ? (
          <Card elevation="md" style={styles.card}>
            <View style={styles.header}>
              <FontAwesome5 name="file-alt" size={14} color={colors.success} />
              <Text style={styles.heading}>EXTRACTED TEXT (EDITABLE)</Text>
            </View>

            <TextInput
              style={styles.textArea}
              value={extractedText}
              onChangeText={setExtractedText}
              multiline
            />

            <CustomButton
              title="Save as Study Note"
              onPress={handleSaveNote}
              loading={saving}
              style={{ marginTop: 12 }}
            />
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  card: { padding: spacing.md, marginBottom: spacing.md },
  btnRow: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    gap: 8,
  },
  actionBtnText: { fontSize: 12, fontWeight: '700', color: colors.text },
  previewImage: {
    width: '100%',
    height: 180,
    borderRadius: radius.md,
    marginTop: 14,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  heading: { fontSize: 11, fontWeight: '800', color: colors.success, letterSpacing: 1.2 },
  textArea: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    minHeight: 120,
    fontSize: 13,
    lineHeight: 20,
    color: colors.text,
  },
});
