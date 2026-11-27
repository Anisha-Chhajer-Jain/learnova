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
import { useRouter, useLocalSearchParams } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { FontAwesome5 } from "@expo/vector-icons";
import colors, { radius, spacing } from "../../constants/theme";
import useResponsive from "../../hooks/useResponsive";
import ScreenHeader from "../../components/ScreenHeader";
import MessageBubble from "../../components/community/MessageBubble";
import ResourceCard from "../../components/community/ResourceCard";
import SessionCard from "../../components/community/SessionCard";
import MemberCard from "../../components/community/MemberCard";
import BottomSheetModal from "../../components/common/BottomSheetModal";
import CustomButton from "../../src/components/CustomButton";
import groupService from "../../services/groupService";

const TABS = ["Discussion", "Resources", "Members", "Sessions"];

export default function GroupDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const groupId = params.id || "grp_1";
  const { horizontalPadding, centeredContainer, scale } = useResponsive();

  const [group, setGroup] = useState(null);
  const [activeTab, setActiveTab] = useState("Discussion");
  const [messages, setMessages] = useState([]);
  const [resources, setResources] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [members, setMembers] = useState([]);
  
  // Chat input
  const [chatText, setChatText] = useState("");
  const [sending, setSending] = useState(false);

  // Modals
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [newResourceTitle, setNewResourceTitle] = useState("");
  const [newResourceType, setNewResourceType] = useState("pdf");

  const [sessionModalVisible, setSessionModalVisible] = useState(false);
  const [newSessionTitle, setNewSessionTitle] = useState("");
  const [newSessionDate, setNewSessionDate] = useState("Tomorrow");
  const [newSessionTime, setNewSessionTime] = useState("6:00 PM");
  const [newSessionDuration, setNewSessionDuration] = useState("45 mins");

  const [copiedCode, setCopiedCode] = useState(false);

  const loadAll = async () => {
    try {
      const g = await groupService.getGroupById(groupId);
      setGroup(g);
      setMembers(g?.members || []);

      const [m, r, s] = await Promise.all([
        groupService.getMessages(groupId),
        groupService.getResources(groupId),
        groupService.getSessions(groupId),
      ]);
      setMessages(m);
      setResources(r);
      setSessions(s);
    } catch (e) {
      console.log("Error loading group details:", e);
    }
  };

  useEffect(() => {
    loadAll();
  }, [groupId]);

  const handleSendMessage = async () => {
    if (!chatText.trim()) return;
    setSending(true);
    try {
      const msg = await groupService.sendMessage(groupId, chatText.trim());
      setMessages((prev) => [...prev, msg]);
      setChatText("");
    } catch {}
    setSending(false);
  };

  const handleDeleteMessage = async (msgId) => {
    await groupService.deleteMessage(groupId, msgId);
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
  };

  const handleUploadResource = async () => {
    if (!newResourceTitle.trim()) {
      Alert.alert("Title Required", "Please enter a title for this note/resource.");
      return;
    }
    await groupService.uploadResource(groupId, {
      title: newResourceTitle.trim(),
      type: newResourceType,
      size: "2.1 MB",
    });
    setNewResourceTitle("");
    setUploadModalVisible(false);
    const r = await groupService.getResources(groupId);
    setResources(r);
  };

  const handleCreateSession = async () => {
    if (!newSessionTitle.trim()) {
      Alert.alert("Title Required", "Please enter a study session title.");
      return;
    }
    await groupService.createSession(groupId, {
      title: newSessionTitle.trim(),
      date: newSessionDate,
      startTime: newSessionTime,
      duration: newSessionDuration,
    });
    setNewSessionTitle("");
    setSessionModalVisible(false);
    const s = await groupService.getSessions(groupId);
    setSessions(s);
  };

  const handleToggleJoinSession = async (sess) => {
    await groupService.toggleJoinSession(groupId, sess.id);
    const s = await groupService.getSessions(groupId);
    setSessions(s);
  };

  const copyInvite = async () => {
    if (group?.inviteCode) {
      await Clipboard.setStringAsync(group.inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  if (!group) return null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.main, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
        {/* Top Header */}
        <ScreenHeader
          eyebrow={group.subject || "Study Group"}
          title={group.name}
          description={`${group.membersCount || 1} members • Admin: ${group.adminName || "You"}`}
          showBack
          action={
            <Pressable onPress={copyInvite} style={styles.invitePill}>
              <FontAwesome5 name={copiedCode ? "check" : "share-alt"} size={11} color={colors.primary} />
              <Text style={styles.invitePillText}>
                {copiedCode ? "Copied" : group.inviteCode || "Invite"}
              </Text>
            </Pressable>
          }
        />

        {/* Tab Selector */}
        <View style={styles.tabBar}>
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tabItem, active && styles.tabItemActive]}
              >
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {tab}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* TAB 1: DISCUSSION / CHAT */}
        {activeTab === "Discussion" && (
          <View style={styles.chatContainer}>
            <ScrollView
              style={styles.chatScroll}
              contentContainerStyle={styles.chatContent}
              showsVerticalScrollIndicator={false}
            >
              {messages.length === 0 ? (
                <View style={styles.emptyBox}>
                  <FontAwesome5 name="comments" size={32} color={colors.muted} style={{ marginBottom: 8 }} />
                  <Text style={styles.emptyTitle}>No messages yet</Text>
                  <Text style={styles.emptySub}>Start the academic conversation or ask a question!</Text>
                </View>
              ) : (
                messages.map((m) => (
                  <MessageBubble
                    key={m.id}
                    message={m}
                    onDelete={handleDeleteMessage}
                  />
                ))
              )}
            </ScrollView>

            {/* Chat Input Bar */}
            <View style={styles.inputBar}>
              <Pressable
                onPress={() => {
                  Alert.alert("Attachment", "Attach document or image from device.");
                }}
                style={styles.attachBtn}
              >
                <FontAwesome5 name="paperclip" size={15} color={colors.muted} />
              </Pressable>

              <TextInput
                style={styles.chatInput}
                placeholder="Ask a question or share info..."
                placeholderTextColor={colors.muted}
                value={chatText}
                onChangeText={setChatText}
                onSubmitEditing={handleSendMessage}
              />

              <Pressable
                onPress={handleSendMessage}
                disabled={sending || !chatText.trim()}
                style={[
                  styles.sendBtn,
                  !chatText.trim() && { backgroundColor: colors.border },
                ]}
              >
                <FontAwesome5 name="paper-plane" size={14} color="#fff" />
              </Pressable>
            </View>
          </View>
        )}

        {/* TAB 2: RESOURCES */}
        {activeTab === "Resources" && (
          <ScrollView
            style={styles.tabContentScroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.sectionTop}>
              <Text style={styles.sectionCountText}>
                {resources.length} shared materials
              </Text>
              <Pressable
                onPress={() => setUploadModalVisible(true)}
                style={styles.addBtn}
              >
                <FontAwesome5 name="upload" size={12} color="#fff" />
                <Text style={styles.addBtnText}>Upload Notes</Text>
              </Pressable>
            </View>

            {resources.map((res) => (
              <ResourceCard
                key={res.id}
                resource={res}
                onDownload={(r) => Alert.alert("Download Note", `Downloading ${r.title}...`)}
              />
            ))}

            {resources.length === 0 && (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No resources uploaded yet</Text>
                <Text style={styles.emptySub}>Be the first to share a cheat sheet or PDF notes!</Text>
              </View>
            )}
          </ScrollView>
        )}

        {/* TAB 3: MEMBERS */}
        {activeTab === "Members" && (
          <ScrollView
            style={styles.tabContentScroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.sectionTop}>
              <Text style={styles.sectionCountText}>
                {members.length} Active Students
              </Text>
            </View>

            {members.map((mem) => (
              <MemberCard key={mem.id} member={mem} />
            ))}
          </ScrollView>
        )}

        {/* TAB 4: SESSIONS */}
        {activeTab === "Sessions" && (
          <ScrollView
            style={styles.tabContentScroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.sectionTop}>
              <Text style={styles.sectionCountText}>Scheduled Group Sessions</Text>
              <Pressable
                onPress={() => setSessionModalVisible(true)}
                style={styles.addBtn}
              >
                <FontAwesome5 name="plus" size={12} color="#fff" />
                <Text style={styles.addBtnText}>Schedule Session</Text>
              </Pressable>
            </View>

            {sessions.map((sess) => (
              <SessionCard
                key={sess.id}
                session={sess}
                onToggleJoin={handleToggleJoinSession}
              />
            ))}

            {sessions.length === 0 && (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No sessions scheduled</Text>
                <Text style={styles.emptySub}>Schedule a study session before exams!</Text>
              </View>
            )}
          </ScrollView>
        )}

        {/* Upload Resource Modal */}
        <BottomSheetModal
          visible={uploadModalVisible}
          onClose={() => setUploadModalVisible(false)}
          title="Share Notes & Resources"
          subtitle="Upload study materials to share with group members"
        >
          <View style={styles.modalForm}>
            <Text style={styles.modalLabel}>Resource Title *</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Chapter 4 Practice Questions PDF"
              placeholderTextColor={colors.muted}
              value={newResourceTitle}
              onChangeText={setNewResourceTitle}
            />

            <Text style={styles.modalLabel}>Resource Type</Text>
            <View style={styles.typeRow}>
              {["pdf", "image", "link"].map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setNewResourceType(t)}
                  style={[
                    styles.typeChip,
                    newResourceType === t && styles.typeChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      newResourceType === t && styles.typeChipTextActive,
                    ]}
                  >
                    {t.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </View>

            <CustomButton
              title="Upload & Share"
              onPress={handleUploadResource}
              style={{ marginTop: 14 }}
            />
          </View>
        </BottomSheetModal>

        {/* Schedule Session Modal */}
        <BottomSheetModal
          visible={sessionModalVisible}
          onClose={() => setSessionModalVisible(false)}
          title="Schedule Study Session"
          subtitle="Set a date and time for group revision"
        >
          <View style={styles.modalForm}>
            <Text style={styles.modalLabel}>Session Topic / Title *</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Midterm Mock Exam Sprint"
              placeholderTextColor={colors.muted}
              value={newSessionTitle}
              onChangeText={setNewSessionTitle}
            />

            <Text style={styles.modalLabel}>Date</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Today / Tomorrow / Nov 28"
              placeholderTextColor={colors.muted}
              value={newSessionDate}
              onChangeText={setNewSessionDate}
            />

            <Text style={styles.modalLabel}>Starting Time</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 7:00 PM"
              placeholderTextColor={colors.muted}
              value={newSessionTime}
              onChangeText={setNewSessionTime}
            />

            <Text style={styles.modalLabel}>Duration</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="45 mins"
              placeholderTextColor={colors.muted}
              value={newSessionDuration}
              onChangeText={setNewSessionDuration}
            />

            <CustomButton
              title="Confirm Session"
              onPress={handleCreateSession}
              style={{ marginTop: 14 }}
            />
          </View>
        </BottomSheetModal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  main: { flex: 1, paddingTop: spacing.xs },
  invitePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  invitePillText: { color: colors.primary, fontSize: 11, fontWeight: "800" },
  tabBar: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: radius.md,
  },
  tabItemActive: { backgroundColor: colors.primary },
  tabLabel: { fontSize: 12, fontWeight: "700", color: colors.muted },
  tabLabelActive: { color: "#fff" },
  chatContainer: { flex: 1 },
  chatScroll: { flex: 1 },
  chatContent: { paddingVertical: spacing.xs, flexGrow: 1, justifyContent: "flex-end" },
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginVertical: spacing.sm,
    gap: 6,
  },
  attachBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  chatInput: { flex: 1, color: colors.text, fontSize: 14, paddingHorizontal: 6 },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  tabContentScroll: { flex: 1, paddingVertical: spacing.xs },
  sectionTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  sectionCountText: { fontSize: 13, fontWeight: "700", color: colors.muted },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  addBtnText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  emptyBox: {
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginVertical: spacing.md,
  },
  emptyTitle: { fontSize: 14, fontWeight: "700", color: colors.text, marginBottom: 4 },
  emptySub: { fontSize: 12, color: colors.muted, textAlign: "center" },
  modalForm: { gap: 10 },
  modalLabel: { fontSize: 12, fontWeight: "700", color: colors.text },
  modalInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 44,
    color: colors.text,
    fontSize: 14,
  },
  typeRow: { flexDirection: "row", gap: 10 },
  typeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  typeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeChipText: { fontSize: 12, fontWeight: "700", color: colors.muted },
  typeChipTextActive: { color: "#fff" },
});
