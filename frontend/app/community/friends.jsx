import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import useResponsive from "../../hooks/useResponsive";
import ScreenHeader from "../../components/ScreenHeader";
import FriendCard from "../../components/community/FriendCard";
import BottomSheetModal from "../../components/common/BottomSheetModal";
import CustomButton from "../../src/components/CustomButton";
import socialService from "../../services/socialService";

export default function FriendsScreen() {
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [friendUsername, setFriendUsername] = useState("");
  const [adding, setAdding] = useState(false);

  const loadData = async () => {
    try {
      const [f, r] = await Promise.all([
        socialService.getFriends(),
        socialService.getFriendRequests(),
      ]);
      setFriends(f);
      setRequests(r);
    } catch {}
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddFriend = async () => {
    if (!friendUsername.trim()) {
      Alert.alert("Missing Username", "Please enter a username or email to search.");
      return;
    }
    setAdding(true);
    try {
      await socialService.sendFriendRequest(friendUsername.trim());
      setFriendUsername("");
      setAddModalVisible(false);
      Alert.alert("Request Sent", "Friend request sent successfully!");
      loadData();
    } catch {
      Alert.alert("Error", "Could not send friend request.");
    } finally {
      setAdding(false);
    }
  };

  const handleAccept = async (reqId) => {
    await socialService.acceptFriendRequest(reqId);
    loadData();
  };

  const handleReject = async (reqId) => {
    await socialService.rejectFriendRequest(reqId);
    loadData();
  };

  const filteredFriends = friends.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
          eyebrow="Social Learning"
          title="Study Friends"
          description="Connect, motivate each other, and compare study streaks."
          showBack
          action={
            <Pressable
              onPress={() => setAddModalVisible(true)}
              style={styles.addBtn}
            >
              <FontAwesome5 name="user-plus" size={12} color="#fff" />
              <Text style={styles.addBtnText}>Add Friend</Text>
            </Pressable>
          }
        />

        {/* Search Friends */}
        <View style={styles.searchBar}>
          <FontAwesome5 name="search" size={14} color={colors.muted} />
          <TextInput
            placeholder="Search by name or @username..."
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
        </View>

        {/* Pending Requests Section */}
        {requests.length > 0 ? (
          <View style={styles.requestsCard}>
            <Text style={styles.sectionHeading}>
              PENDING FRIEND REQUESTS ({requests.length})
            </Text>
            {requests.map((req) => (
              <View key={req.id} style={styles.requestRow}>
                <View style={styles.requestAvatar}>
                  <FontAwesome5 name={req.avatar || "user"} size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.requestName}>{req.name}</Text>
                  <Text style={styles.requestUser}>{req.username}</Text>
                </View>
                <View style={styles.requestActions}>
                  <Pressable
                    onPress={() => handleAccept(req.id)}
                    style={styles.acceptBtn}
                  >
                    <FontAwesome5 name="check" size={12} color="#fff" />
                  </Pressable>
                  <Pressable
                    onPress={() => handleReject(req.id)}
                    style={styles.rejectBtn}
                  >
                    <FontAwesome5 name="times" size={12} color={colors.muted} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* Friends List */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { fontSize: scale(17) }]}>
            All Friends ({filteredFriends.length})
          </Text>
        </View>

        {filteredFriends.map((friend) => (
          <FriendCard key={friend.id} friend={friend} />
        ))}

        {filteredFriends.length === 0 && (
          <View style={styles.emptyBox}>
            <FontAwesome5 name="user-friends" size={32} color={colors.muted} style={{ marginBottom: 8 }} />
            <Text style={styles.emptyTitle}>No friends found</Text>
            <Text style={styles.emptySub}>Add classmates by username to study and compete together.</Text>
          </View>
        )}

        {/* Add Friend Modal */}
        <BottomSheetModal
          visible={addModalVisible}
          onClose={() => setAddModalVisible(false)}
          title="Add Study Friend"
          subtitle="Send a request using username or email address"
        >
          <View style={{ gap: 12 }}>
            <Text style={styles.inputLabel}>USERNAME OR EMAIL</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. @priyacodes or alex@university.edu"
              placeholderTextColor={colors.muted}
              value={friendUsername}
              onChangeText={setFriendUsername}
              autoCapitalize="none"
            />
            <CustomButton
              title="Send Friend Request"
              onPress={handleAddFriend}
              loading={adding}
              style={{ marginTop: 8 }}
            />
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
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  addBtnText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, marginLeft: 8, color: colors.text, fontSize: 14 },
  requestsCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  sectionHeading: { fontSize: 10, fontWeight: "800", color: colors.muted, letterSpacing: 1.2, marginBottom: 8 },
  requestRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  requestAvatar: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  requestName: { fontSize: 13, fontWeight: "700", color: colors.text },
  requestUser: { fontSize: 11, color: colors.muted },
  requestActions: { flexDirection: "row", gap: 8 },
  acceptBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.success,
    alignItems: "center",
    justifyContent: "center",
  },
  rejectBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionHeader: { marginBottom: spacing.sm, marginTop: 4 },
  sectionTitle: { fontWeight: "800", color: colors.text },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.md,
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: colors.text, marginBottom: 4 },
  emptySub: { fontSize: 12, color: colors.muted, textAlign: "center" },
  inputLabel: { fontSize: 11, fontWeight: "800", color: colors.muted, letterSpacing: 1.2 },
  modalInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 46,
    color: colors.text,
    fontSize: 14,
  },
});
