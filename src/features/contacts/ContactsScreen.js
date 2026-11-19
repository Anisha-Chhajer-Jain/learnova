import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Contacts from "expo-contacts";
import AppDialog from "../../components/AppDialog";
import colors from "../../theme/colors";

export default function ContactsScreen() {
  const [contacts, setContacts] = useState([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);

  const filteredContacts = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return contacts.filter((contact) => {
      const phone = contact.phoneNumbers?.[0]?.number || "";
      return !searchTerm
        || contact.name?.toLowerCase().includes(searchTerm)
        || phone.toLowerCase().includes(searchTerm);
    });
  }, [contacts, query]);

  async function loadContacts() {
    setLoading(true);
    setError("");
    try {
      const permission = await Contacts.requestPermissionsAsync();
      if (!permission.granted) {
        setError(permission.canAskAgain
          ? "Contacts permission is needed to choose a classmate from your address book."
          : "Contacts access is blocked. Enable it in device settings if you want to use this feature.");
        return;
      }

      const result = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
        sort: Contacts.SortTypes.FirstName,
        pageSize: 1000,
      });
      setContacts(result.data.filter((contact) => contact.name && contact.phoneNumbers?.length));
      setLoaded(true);
    } catch (contactsError) {
      setError(contactsError.message || "Could not read contacts from this device.");
    } finally {
      setLoading(false);
    }
  }

  async function shareWithContact(contact) {
    const phone = contact.phoneNumbers?.[0]?.number;
    if (!phone) {
      setDialog({ title: "No phone number", message: "This classmate does not have a phone number saved." });
      return;
    }
    if (!message.trim()) {
      setDialog({ title: "Add a study message", message: "Write the study information you want to share first." });
      return;
    }
    const smsUrl = `sms:${phone}?body=${encodeURIComponent(message.trim())}`;
    try {
      const canOpen = await Linking.canOpenURL(smsUrl);
      if (!canOpen) {
        setDialog({ title: "Messaging unavailable", message: "This device cannot open a text message." });
        return;
      }
      await Linking.openURL(smsUrl);
    } catch (shareError) {
      setDialog({ title: "Could not open messaging", message: shareError.message });
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Study with classmates</Text>
        <Text style={styles.description}>
          Contacts are read only when you tap below. UniFlow never edits or
          deletes your address book.
        </Text>
        <TextInput
          accessibilityLabel="Study message to share"
          value={message}
          onChangeText={setMessage}
          placeholder="Write study information to share..."
          placeholderTextColor="#a1a4b6"
          multiline
          style={styles.message}
        />
        <Pressable accessibilityRole="button" disabled={loading} onPress={loadContacts} style={styles.loadButton}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.loadButtonText}>{loaded ? "Refresh contacts" : "Choose from contacts"}</Text>}
        </Pressable>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {loaded ? (
          <>
            <TextInput
              accessibilityLabel="Search contacts"
              value={query}
              onChangeText={setQuery}
              placeholder="Search name or number"
              placeholderTextColor="#a1a4b6"
              style={styles.search}
            />
            {filteredContacts.length ? (
              <FlatList
                data={filteredContacts}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                renderItem={({ item }) => (
                  <View style={styles.contact}>
                    <View style={styles.contactDetails}>
                      <Text style={styles.contactName}>{item.name}</Text>
                      <Text style={styles.phone}>{item.phoneNumbers?.[0]?.number}</Text>
                    </View>
                    <Pressable accessibilityRole="button" onPress={() => shareWithContact(item)} style={styles.shareButton}>
                      <Text style={styles.shareButtonText}>Text</Text>
                    </Pressable>
                  </View>
                )}
              />
            ) : (
              <Text style={styles.empty}>{query ? "No contacts match your search." : "No contacts with phone numbers were found."}</Text>
            )}
          </>
        ) : null}
      </View>
      <AppDialog
        visible={Boolean(dialog)}
        title={dialog?.title}
        message={dialog?.message}
        onCancel={() => setDialog(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: 20 },
  title: { color: colors.text, fontSize: 23, fontWeight: "800" },
  description: { color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 7, marginBottom: 15 },
  message: { minHeight: 90, maxHeight: 140, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, padding: 13, color: colors.text, fontSize: 13, textAlignVertical: "top" },
  loadButton: { minHeight: 48, borderRadius: 13, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginTop: 11 },
  loadButtonText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 11, padding: 11, marginTop: 12, fontSize: 12, lineHeight: 18 },
  search: { height: 45, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.surface, paddingHorizontal: 13, color: colors.text, marginTop: 18, marginBottom: 9, fontSize: 13 },
  list: { paddingBottom: 24 },
  contact: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, padding: 13, marginBottom: 8, gap: 10 },
  contactDetails: { flex: 1 },
  contactName: { color: colors.text, fontSize: 13, fontWeight: "700" },
  phone: { color: colors.muted, fontSize: 11, marginTop: 4 },
  shareButton: { borderRadius: 10, backgroundColor: "#eeedff", paddingVertical: 8, paddingHorizontal: 14 },
  shareButtonText: { color: colors.primaryDark, fontSize: 11, fontWeight: "800" },
  empty: { color: colors.muted, textAlign: "center", padding: 20, fontSize: 12 },
});
