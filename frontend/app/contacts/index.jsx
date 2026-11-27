import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TextInput,
  Pressable,
  Alert,
  Share,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import * as Contacts from 'expo-contacts';
import * as Clipboard from 'expo-clipboard';
import colors, { radius, spacing } from '../../constants/theme';
import ScreenHeader from '../../components/ScreenHeader';

export default function ContactsScreen() {
  const [contacts, setContacts] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    setLoading(true);
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        setPermissionDenied(true);
        setLoading(false);
        return;
      }
      const { data } = await Contacts.getContactsAsync({
        fields: [
          Contacts.Fields.Name,
          Contacts.Fields.PhoneNumbers,
          Contacts.Fields.Emails,
        ],
        sort: Contacts.SortTypes.FirstName,
      });
      const valid = data.filter((c) => c.name);
      setContacts(valid);
      setFiltered(valid);
    } catch (err) {
      Alert.alert('Error', 'Could not load contacts: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = useCallback(
    (text) => {
      setQuery(text);
      if (!text.trim()) {
        setFiltered(contacts);
        return;
      }
      const q = text.toLowerCase();
      setFiltered(
        contacts.filter(
          (c) =>
            c.name?.toLowerCase().includes(q) ||
            c.phoneNumbers?.some((p) => p.number?.includes(q))
        )
      );
    },
    [contacts]
  );

  const getPhone = (contact) =>
    contact.phoneNumbers?.[0]?.number || null;

  const handleCall = (contact) => {
    const phone = getPhone(contact);
    if (!phone) {
      Alert.alert('No phone number', `${contact.name} has no phone number.`);
      return;
    }
    const url = `tel:${phone.replace(/\s/g, '')}`;
    Linking.openURL(url).catch(() =>
      Alert.alert('Error', 'Could not open phone dialer.')
    );
  };

  const handleCopy = async (contact) => {
    const phone = getPhone(contact);
    if (!phone) {
      Alert.alert('No phone number', 'This contact has no number to copy.');
      return;
    }
    await Clipboard.setStringAsync(phone);
    Alert.alert('Copied', `${phone} copied to clipboard.`);
  };

  const handleShare = async (contact) => {
    const phone = getPhone(contact);
    const message = phone
      ? `Contact: ${contact.name}\nPhone: ${phone}`
      : `Contact: ${contact.name}`;
    try {
      await Share.share({ title: contact.name, message });
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const getInitials = (name = '') =>
    name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');

  const AVATAR_COLORS = [
    '#4f46e5', '#7c3aed', '#db2777', '#d97706',
    '#059669', '#0284c7', '#dc2626', '#16a34a',
  ];
  const avatarColor = (name = '') =>
    AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

  if (permissionDenied) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader eyebrow="CONTACTS" title="Phone Contacts" showBack />
        <View style={styles.center}>
          <FontAwesome5 name="address-book" size={48} color={colors.muted} />
          <Text style={styles.permTitle}>Contacts Permission Required</Text>
          <Text style={styles.permDesc}>
            Learnova needs access to your contacts to show them here.
          </Text>
          <Pressable style={styles.openSettingsBtn} onPress={Linking.openSettings}>
            <Text style={styles.openSettingsText}>Open Settings</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const renderItem = ({ item }) => {
    const phone = getPhone(item);
    const initials = getInitials(item.name);
    const bg = avatarColor(item.name);

    return (
      <View style={styles.card}>
        <View style={[styles.avatar, { backgroundColor: bg }]}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>

        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.phone} numberOfLines={1}>
            {phone || 'No phone number'}
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={() => handleCall(item)}
            style={[styles.iconBtn, { backgroundColor: '#ecfdf5' }]}
            hitSlop={4}
          >
            <FontAwesome5 name="phone" size={12} color="#059669" />
          </Pressable>
          <Pressable
            onPress={() => handleCopy(item)}
            style={[styles.iconBtn, { backgroundColor: '#ede9fe' }]}
            hitSlop={4}
          >
            <FontAwesome5 name="copy" size={12} color={colors.primary} />
          </Pressable>
          <Pressable
            onPress={() => handleShare(item)}
            style={[styles.iconBtn, { backgroundColor: '#fff7ed' }]}
            hitSlop={4}
          >
            <FontAwesome5 name="share-alt" size={12} color="#d97706" />
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        eyebrow="CONTACTS"
        title="Phone Contacts"
        description={`${filtered.length} contact${filtered.length !== 1 ? 's' : ''}`}
        showBack
      />

      <View style={styles.searchWrap}>
        <FontAwesome5 name="search" size={13} color={colors.muted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or number..."
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={handleSearch}
          clearButtonMode="while-editing"
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading contacts...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id || item.name}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.center}>
              <FontAwesome5 name="user-slash" size={32} color={colors.muted} />
              <Text style={styles.emptyText}>
                {query ? 'No contacts match your search.' : 'No contacts found.'}
              </Text>
            </View>
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    height: 44,
    color: colors.text,
    fontSize: 14,
  },

  list: { paddingHorizontal: spacing.md, paddingBottom: 32 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 72 },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#fff', fontSize: 15, fontWeight: '800' },

  info: { flex: 1, minWidth: 0 },
  name: { fontSize: 14, fontWeight: '700', color: colors.text },
  phone: { fontSize: 12, color: colors.muted, marginTop: 2 },

  actions: { flexDirection: 'row', gap: 6, marginLeft: 8 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  permTitle: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 16, textAlign: 'center' },
  permDesc: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  openSettingsBtn: {
    marginTop: 20,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: radius.full,
  },
  openSettingsText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  loadingText: { color: colors.muted, fontSize: 13, marginTop: 12 },
  emptyText: { fontSize: 13, color: colors.muted, marginTop: 12, textAlign: 'center' },
});
