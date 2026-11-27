import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import BottomSheetModal from '../../components/common/BottomSheetModal';
import CustomButton from '../../src/components/CustomButton';
import subjectService from '../../services/subjectService';
import { useAuth } from '../../context/AuthContext';

export default function BookmarksScreen() {
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [bookmarks, setBookmarks] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [subject, setSubject] = useState('General');
  const [desc, setDesc] = useState('');

  const loadData = async () => {
    const list = await subjectService.getBookmarks(user?.id || user?._id);
    setBookmarks(list);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdd = async () => {
    if (!title.trim() || !url.trim()) {
      Alert.alert('Required', 'Please enter a title and URL');
      return;
    }
    let formattedUrl = url.trim();
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = `https://${formattedUrl}`;
    }
    await subjectService.createBookmark({
      title: title.trim(),
      url: formattedUrl,
      subject,
      description: desc.trim(),
      userId: user?.id || user?._id || 'workspace',
    });
    setTitle('');
    setUrl('');
    setDesc('');
    setModalVisible(false);
    loadData();
  };

  const handleDelete = (id) => {
    Alert.alert('Delete Bookmark', 'Remove this bookmark?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await subjectService.deleteBookmark(id);
          loadData();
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
          eyebrow="Resource Library"
          title="Educational Bookmarks"
          description="Save documentation, video lectures, and syllabus reference links."
          showBack
          action={
            <Pressable onPress={() => setModalVisible(true)} style={styles.addBtn}>
              <FontAwesome5 name="plus" size={12} color="#fff" />
              <Text style={styles.addBtnText}>Save Link</Text>
            </Pressable>
          }
        />

        <View style={styles.list}>
          {bookmarks.map((bm) => (
            <Card key={bm._id || bm.id} elevation="sm" style={styles.card}>
              <View style={styles.row}>
                <View style={styles.iconBox}>
                  <FontAwesome5 name="bookmark" size={18} color={colors.primary} />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{bm.title}</Text>
                  <Text style={styles.urlText} numberOfLines={1}>
                    {bm.url}
                  </Text>
                  {bm.description ? (
                    <Text style={styles.descText}>{bm.description}</Text>
                  ) : null}
                  <Text style={styles.subBadge}>{bm.subject}</Text>
                </View>

                <View style={styles.actions}>
                  <Pressable
                    onPress={() => Linking.openURL(bm.url).catch(() => {})}
                    style={styles.openBtn}
                  >
                    <FontAwesome5 name="external-link-alt" size={12} color={colors.primary} />
                  </Pressable>
                  <Pressable onPress={() => handleDelete(bm._id || bm.id)} style={styles.delBtn}>
                    <FontAwesome5 name="trash-alt" size={12} color={colors.muted} />
                  </Pressable>
                </View>
              </View>
            </Card>
          ))}
        </View>

        {/* Modal */}
        <BottomSheetModal
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          title="Bookmark Resource Link"
          subtitle="Save reference websites, research papers, and course portals"
        >
          <View style={styles.modalForm}>
            <Text style={styles.label}>RESOURCE TITLE *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. MIT 6.006 Lecture 1"
              placeholderTextColor={colors.muted}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>WEB ADDRESS (URL) *</Text>
            <TextInput
              style={styles.input}
              placeholder="https://ocw.mit.edu/..."
              placeholderTextColor={colors.muted}
              value={url}
              onChangeText={setUrl}
              autoCapitalize="none"
              keyboardType="url"
            />

            <Text style={styles.label}>SUBJECT</Text>
            <TextInput
              style={styles.input}
              placeholder="Computer Science / Math"
              placeholderTextColor={colors.muted}
              value={subject}
              onChangeText={setSubject}
            />

            <Text style={styles.label}>DESCRIPTION / NOTES</Text>
            <TextInput
              style={styles.input}
              placeholder="Key topics covered..."
              placeholderTextColor={colors.muted}
              value={desc}
              onChangeText={setDesc}
            />

            <CustomButton title="Save Bookmark" onPress={handleAdd} style={{ marginTop: 12 }} />
          </View>
        </BottomSheetModal>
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
    backgroundColor: colors.primary,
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
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 14, fontWeight: '800', color: colors.text },
  urlText: { fontSize: 12, color: colors.primary, marginTop: 2 },
  descText: { fontSize: 12, color: colors.muted, marginTop: 4 },
  subBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.muted,
    backgroundColor: colors.background,
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.xs,
    marginTop: 6,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  openBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  delBtn: { padding: 6 },
  modalForm: { gap: 10 },
  label: { fontSize: 11, fontWeight: '800', color: colors.muted, letterSpacing: 1.2 },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 44,
    color: colors.text,
    fontSize: 14,
  },
});
