import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppDialog from "../../components/AppDialog";
import { fetchDeviceContacts } from "./contactsService";
import { shareTextContent } from "../sharing/shareService";
import colors from "../../theme/colors";

export default function ContactsScreen() {
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);

  const filteredContacts = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return contacts.filter((contact) => {
      const phone = contact.phoneNumbers?.[0]?.number || "";
      return (
        !searchTerm ||
        contact.name?.toLowerCase().includes(searchTerm) ||
        phone.toLowerCase().includes(searchTerm)
      );
    });
  }, [contacts, query]);

  async function loadContacts() {
    setLoading(true);
    setError("");
    setStatusMessage("");
    try {
      const list = await fetchDeviceContacts();
      setContacts(list);
      setLoaded(true);
      setStatusMessage(`Loaded ${list.length} contacts on this device.`);
    } catch (contactsError) {
      setError(contactsError.message || "Could not read contacts from this device.");
    } finally {
      setLoading(false);
    }
  }

  async function handleShareWithBuddy() {
    setError("");
    setStatusMessage("");
    if (!selectedContact) {
      setDialog({ title: "Select a classmate", message: "Tap a contact first to choose your study buddy." });
      return;
    }
    const resourceText = message.trim() || `Study resource shared from Learnova for ${selectedContact.name}.`;
    try {
      const result = await shareTextContent(resourceText, `Share with ${selectedContact.name}`);
      if (result.status === "shared") {
        setStatusMessage(`Opened share sheet to send study material to ${selectedContact.name}.`);
      } else {
        setStatusMessage("Share sheet dismissed.");
      }
    } catch (shareError) {
      setDialog({ title: "Could not share study resource", message: shareError.message });
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.eyebrow}>STUDY BUDDIES</Text>
        <Text style={styles.title}>Connect with classmates</Text>
        <Text style={styles.description}>
          Contacts are read only after you grant permission. Learnova never modifies, deletes, or uploads your address book.
        </Text>

        <Pressable accessibilityRole="button" disabled={loading} onPress={loadContacts} style={styles.loadButton}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.loadButtonText}>{loaded ? "Refresh Study Buddies" : "Load device contacts"}</Text>
          )}
        </Pressable>

        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {statusMessage ? <Text accessibilityRole="status" style={styles.status}>{statusMessage}</Text> : null}

        {selectedContact ? (
          <View style={styles.selectedCard}>
            <View style={styles.selectedHeader}>
              <View style={styles.selectedCopy}>
                <Text style={styles.selectedBadge}>SELECTED STUDY BUDDY</Text>
                <Text style={styles.selectedName}>{selectedContact.name}</Text>
                <Text style={styles.selectedMeta}>
                  {selectedContact.phoneNumbers?.[0]?.number || "No phone number"}
                  {selectedContact.emails?.[0]?.email ? ` · ${selectedContact.emails[0].email}` : ""}
                </Text>
              </View>
              <Pressable accessibilityRole="button" onPress={() => setSelectedContact(null)}>
                <Text style={styles.clearText}>Clear</Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Study resource to share"
              value={message}
              onChangeText={setMessage}
              placeholder="Write a study note, summary, or plan to share..."
              placeholderTextColor="#a1a4b6"
              multiline
              style={styles.message}
            />
            <Pressable accessibilityRole="button" onPress={handleShareWithBuddy} style={styles.shareAction}>
              <Text style={styles.shareActionText}>Share Study Resource via Share Sheet</Text>
            </Pressable>
          </View>
        ) : null}

        {loaded ? (
          <>
            <TextInput
              accessibilityLabel="Search contacts"
              value={query}
              onChangeText={setQuery}
              placeholder="Search classmates by name or number"
              placeholderTextColor="#a1a4b6"
              style={styles.search}
            />
            {filteredContacts.length ? (
              <FlatList
                data={filteredContacts}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                renderItem={({ item }) => {
                  const isSelected = selectedContact?.id === item.id;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setSelectedContact(item)}
                      style={[styles.contact, isSelected && styles.selectedContactRow]}
                    >
                      <View style={styles.contactDetails}>
                        <Text style={styles.contactName}>{item.name}</Text>
                        <Text style={styles.phone}>
                          {item.phoneNumbers?.[0]?.number || item.emails?.[0]?.email || "No number listed"}
                        </Text>
                      </View>
                      <View style={styles.selectPill}>
                        <Text style={styles.selectPillText}>{isSelected ? "Selected" : "Select"}</Text>
                      </View>
                    </Pressable>
                  );
                }}
              />
            ) : (
              <Text style={styles.empty}>
                {query ? "No contacts match your search." : "No contacts with phone numbers or emails were found."}
              </Text>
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
  eyebrow: { color: colors.primary, fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  title: { color: colors.text, fontSize: 23, fontWeight: "800", marginTop: 6 },
  description: { color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 6, marginBottom: 14 },
  loadButton: { minHeight: 48, borderRadius: 13, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  loadButtonText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 11, padding: 11, marginTop: 12, fontSize: 12, lineHeight: 18 },
  status: { color: colors.success, backgroundColor: "#eaf7f2", borderRadius: 11, padding: 11, marginTop: 12, fontSize: 12, lineHeight: 18 },
  selectedCard: { borderWidth: 1, borderColor: colors.primary, borderRadius: 16, backgroundColor: colors.surface, padding: 14, marginTop: 14 },
  selectedHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  selectedCopy: { flex: 1, marginRight: 8 },
  selectedBadge: { color: colors.primary, fontSize: 9, fontWeight: "800", letterSpacing: 1.1 },
  selectedName: { color: colors.text, fontSize: 16, fontWeight: "800", marginTop: 3 },
  selectedMeta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  clearText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  message: { minHeight: 74, maxHeight: 120, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: "#fff", padding: 11, color: colors.text, fontSize: 13, textAlignVertical: "top" },
  shareAction: { minHeight: 44, borderRadius: 11, backgroundColor: "#eeedff", alignItems: "center", justifyContent: "center", marginTop: 10 },
  shareActionText: { color: colors.primaryDark, fontSize: 12, fontWeight: "800" },
  search: { height: 45, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.surface, paddingHorizontal: 13, color: colors.text, marginTop: 14, marginBottom: 9, fontSize: 13 },
  list: { paddingBottom: 24 },
  contact: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, padding: 13, marginBottom: 8, gap: 10 },
  selectedContactRow: { borderColor: colors.primary, backgroundColor: "#f7f6ff" },
  contactDetails: { flex: 1 },
  contactName: { color: colors.text, fontSize: 13, fontWeight: "700" },
  phone: { color: colors.muted, fontSize: 11, marginTop: 4 },
  selectPill: { borderRadius: 10, backgroundColor: "#eeedff", paddingVertical: 7, paddingHorizontal: 12 },
  selectPillText: { color: colors.primaryDark, fontSize: 11, fontWeight: "800" },
  empty: { color: colors.muted, textAlign: "center", padding: 20, fontSize: 12 },
});
