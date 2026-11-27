import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import subjectService from '../../services/subjectService';
import { useAuth } from '../../context/AuthContext';

export default function PdfLibraryScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);

  const loadDocs = async () => {
    const list = await subjectService.getDocuments(user?.id || user?._id);
    setDocuments(list);
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const file = result.assets[0];
        setUploading(true);
        await subjectService.saveDocument({
          title: file.name,
          originalName: file.name,
          fileUrl: file.uri,
          fileSize: `${Math.round(file.size / 1024)} KB`,
          fileType: 'pdf',
          subject: 'Computer Science',
          userId: user?.id || user?._id || 'workspace',
        });
        loadDocs();
      }
    } catch {
      Alert.alert('Upload Error', 'Could not access file picker.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (id, title) => {
    Alert.alert('Delete PDF', `Remove "${title}" from your library?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await subjectService.deleteDocument(id);
          loadDocs();
        },
      },
    ]);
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
          eyebrow="Study Documents"
          title="PDF Library"
          description="Store, view, and summarize textbooks and lecture slides."
          showBack
          action={
            <Pressable onPress={handlePickDocument} style={styles.addBtn}>
              <FontAwesome5 name="cloud-upload-alt" size={12} color="#fff" />
              <Text style={styles.addBtnText}>{uploading ? 'Adding...' : 'Upload PDF'}</Text>
            </Pressable>
          }
        />

        <View style={styles.list}>
          {documents.map((doc) => (
            <Card key={doc._id || doc.id} elevation="sm" style={styles.card}>
              <View style={styles.row}>
                <View style={styles.iconBox}>
                  <FontAwesome5 name="file-pdf" size={22} color={colors.danger} />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.title} numberOfLines={1}>
                    {doc.title}
                  </Text>
                  <Text style={styles.meta}>
                    {doc.fileSize} • {doc.subject || 'General'}
                  </Text>
                </View>

                <View style={styles.actions}>
                  <Pressable
                    onPress={() => {
                      router.push({
                        pathname: '/ai-assistant/pdf-summarizer',
                        params: { title: doc.title },
                      });
                    }}
                    style={styles.aiBtn}
                  >
                    <FontAwesome5 name="magic" size={11} color={colors.primary} />
                    <Text style={styles.aiBtnText}>Summarize</Text>
                  </Pressable>

                  <Pressable onPress={() => handleDelete(doc._id || doc.id, doc.title)} style={styles.delBtn}>
                    <FontAwesome5 name="trash-alt" size={12} color={colors.muted} />
                  </Pressable>
                </View>
              </View>
            </Card>
          ))}
        </View>

        {documents.length === 0 && (
          <View style={styles.emptyBox}>
            <FontAwesome5 name="file-pdf" size={32} color={colors.muted} style={{ marginBottom: 8 }} />
            <Text style={styles.emptyTitle}>No PDFs uploaded yet</Text>
            <Text style={styles.emptySub}>Upload your course syllabus or lecture slides to generate AI summaries and quizzes.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { paddingVertical: spacing.md },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.danger,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  addBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  list: { gap: 10 },
  card: { padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 14, fontWeight: '800', color: colors.text },
  meta: { fontSize: 11, color: colors.muted, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  aiBtnText: { color: colors.primary, fontSize: 11, fontWeight: '800' },
  delBtn: { padding: 6 },
  emptyBox: {
    backgroundColor: colors.surface,
    padding: 30,
    borderRadius: radius.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 20,
  },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  emptySub: { fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 4 },
});
