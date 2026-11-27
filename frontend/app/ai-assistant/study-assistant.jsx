import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import colors, { radius, spacing } from '../../constants/theme';
import useResponsive from '../../hooks/useResponsive';
import ScreenHeader from '../../components/ScreenHeader';
import Card from '../../components/common/Card';
import aiService from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';

export default function StudyAssistantScreen() {
  const { user } = useAuth();
  const { horizontalPadding, centeredContainer, scale } = useResponsive();
  const scrollRef = useRef(null);

  const [messages, setMessages] = useState([
    {
      role: 'model',
      content: 'Hello! I am your Learnova AI Study Tutor. Ask me any academic question, formula derivation, or exam concept!',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatId, setChatId] = useState(null);

  const handleSend = async () => {
    if (!inputText.trim() || loading) return;

    const userMsg = {
      role: 'user',
      content: inputText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setLoading(true);

    try {
      const historyPayload = messages.map((m) => ({ role: m.role, content: m.content }));
      const res = await aiService.askQuestion(userMsg.content, chatId, historyPayload);

      if (res.chatId) setChatId(res.chatId);

      const aiMsg = {
        role: 'model',
        content: res.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          content: 'I had trouble connecting. Please check your network and retry.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const startNewChat = () => {
    setChatId(null);
    setMessages([
      {
        role: 'model',
        content: 'Started a new session! What would you like to master today?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
        <ScreenHeader
          eyebrow="AI Tutor"
          title="Study Assistant"
          description="Interactive explanations and continuous academic guidance."
          showBack
          action={
            <Pressable onPress={startNewChat} style={styles.newChatBtn}>
              <FontAwesome5 name="plus" size={11} color={colors.primary} />
              <Text style={styles.newChatText}>New Chat</Text>
            </Pressable>
          }
        />

        <ScrollView
          ref={scrollRef}
          style={styles.chatScroll}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((m, idx) => {
            const isUser = m.role === 'user';
            return (
              <View
                key={idx}
                style={[
                  styles.msgRow,
                  isUser ? styles.msgRowUser : styles.msgRowAi,
                ]}
              >
                {!isUser ? (
                  <View style={styles.aiAvatar}>
                    <FontAwesome5 name="robot" size={14} color="#fff" />
                  </View>
                ) : null}

                <View
                  style={[
                    styles.bubble,
                    isUser ? styles.bubbleUser : styles.bubbleAi,
                  ]}
                >
                  <Text style={[styles.bubbleText, isUser ? styles.textUser : styles.textAi]}>
                    {m.content}
                  </Text>
                  <Text style={[styles.timeText, isUser ? styles.timeUser : styles.timeAi]}>
                    {m.timestamp}
                  </Text>
                </View>
              </View>
            );
          })}

          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.loadingText}>Learnova AI is composing explanation...</Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Ask anything (e.g. Explain Dijkstra's algorithm)..."
            placeholderTextColor={colors.muted}
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={handleSend}
          />
          <Pressable
            onPress={handleSend}
            disabled={!inputText.trim() || loading}
            style={[
              styles.sendBtn,
              (!inputText.trim() || loading) && styles.sendBtnDisabled,
            ]}
          >
            <FontAwesome5 name="arrow-up" size={14} color="#fff" />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingTop: spacing.xs },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  newChatText: { color: colors.primary, fontSize: 11, fontWeight: '800' },
  chatScroll: { flex: 1 },
  chatContent: { paddingVertical: spacing.sm, gap: 10 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgRowUser: { justifyContent: 'flex-end' },
  msgRowAi: { justifyContent: 'flex-start' },
  aiAvatar: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleUser: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 2,
  },
  bubbleAi: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 2,
  },
  bubbleText: { fontSize: 14, lineHeight: 21 },
  textUser: { color: '#fff' },
  textAi: { color: colors.text },
  timeText: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },
  timeUser: { color: 'rgba(255,255,255,0.7)' },
  timeAi: { color: colors.muted },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  loadingText: { fontSize: 12, color: colors.muted },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 48,
    marginVertical: spacing.sm,
    gap: 8,
  },
  input: { flex: 1, color: colors.text, fontSize: 14 },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: colors.border },
});
