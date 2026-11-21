import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import api, { getApiErrorMessage } from "../services/api";
import ScreenHeader from "../components/ScreenHeader";
import colors from "../theme/colors";

const MODES = ["Tutor", "Summary", "Quiz"];

function getSubmitLabel(mode) {
  if (mode === "Tutor") return "Ask tutor";
  if (mode === "Summary") return "Summarize notes";
  return "Create quiz";
}

function getResultTitle(mode) {
  return mode === "Tutor" ? "Tutor answer" : "Study summary";
}

export default function AIStudyScreen() {
  const [mode, setMode] = useState("Tutor");
  const [question, setQuestion] = useState("");
  const [studyText, setStudyText] = useState("");
  const [result, setResult] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    setResult("");
    setQuiz(null);
    setQuizFinished(false);
    setAnswers([]);
    setQuestionIndex(0);

    if (mode === "Tutor" && question.trim().length < 3) {
      setError("Enter a question with at least 3 characters.");
      return;
    }
    if (mode !== "Tutor" && studyText.trim().length < 30) {
      setError("Add at least 30 characters of study notes.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "Tutor") {
        const response = await api.post("/ai/tutor", { question: question.trim(), context: studyText.trim() });
        setResult(response.data.answer);
      } else if (mode === "Summary") {
        const response = await api.post("/ai/summarize", { text: studyText.trim() });
        setResult(response.data.summary);
      } else {
        const response = await api.post("/ai/quiz", { text: studyText.trim(), questionCount: 5 });
        setQuiz(response.data.quiz);
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, `Could not ${mode.toLowerCase()} your study material.`));
    } finally {
      setLoading(false);
    }
  }

  function chooseAnswer(optionIndex) {
    if (answers[questionIndex] != null) return;
    setError("");
    setAnswers((current) => {
      const next = [...current];
      next[questionIndex] = optionIndex;
      return next;
    });
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
    setResult("");
    setQuiz(null);
    setQuizFinished(false);
  }

  function nextQuestion() {
    if (answers[questionIndex] == null) {
      setError("Choose an answer before continuing.");
      return;
    }
    setError("");
    if (questionIndex === quiz.questions.length - 1) {
      setQuizFinished(true);
    } else {
      setQuestionIndex((current) => current + 1);
    }
  }

  const currentQuestion = quiz?.questions[questionIndex];
  const score = quiz?.questions.reduce(
    (total, item, index) => total + (answers[index] === item.correctAnswer ? 1 : 0),
    0,
  ) || 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ScreenHeader
          eyebrow="Learn at your own pace"
          title="AI Study Buddy"
          description="Ask a question, simplify your notes, or practise with a quiz."
        />
        <View style={styles.modeTabs}>
          {MODES.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === item }}
              disabled={loading}
              onPress={() => changeMode(item)}
              style={[styles.modeTab, mode === item && styles.activeModeTab]}
            >
              <Text style={[styles.modeText, mode === item && styles.activeModeText]}>{item}</Text>
            </Pressable>
          ))}
        </View>

        {mode === "Tutor" ? (
          <>
            <Text style={styles.label}>Your question</Text>
            <TextInput
              accessibilityLabel="Question for the AI tutor"
              value={question}
              onChangeText={setQuestion}
              placeholder="What would you like explained?"
              placeholderTextColor="#a1a4b6"
              multiline
              maxLength={2000}
              style={styles.input}
            />
            <Text style={styles.label}>Optional class notes</Text>
            <TextInput
              accessibilityLabel="Optional context for the AI tutor"
              value={studyText}
              onChangeText={setStudyText}
              placeholder="Add notes for a more relevant answer..."
              placeholderTextColor="#a1a4b6"
              multiline
              maxLength={8000}
              style={[styles.input, styles.optionalInput]}
            />
          </>
        ) : (
          <>
            <Text style={styles.label}>Study notes</Text>
            <TextInput
              accessibilityLabel={`Study notes to ${mode.toLowerCase()}`}
              value={studyText}
              onChangeText={setStudyText}
              placeholder="Paste your notes or a short lesson here..."
              placeholderTextColor="#a1a4b6"
              multiline
              maxLength={mode === "Quiz" ? 10000 : 12000}
              style={[styles.input, styles.studyInput]}
            />
          </>
        )}

        <Text style={styles.privacy}>
          Your text is sent to the CampusMate server and Google Gemini to create a response. Avoid including private information.
        </Text>
        <Pressable accessibilityRole="button" disabled={loading} onPress={submit} style={[styles.primary, loading && styles.disabled]}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{getSubmitLabel(mode)}</Text>}
        </Pressable>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

        {result ? (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>{getResultTitle(mode)}</Text>
            <Text selectable style={styles.resultText}>{result}</Text>
          </View>
        ) : null}

        {quiz && !quizFinished ? (
          <View style={styles.resultCard}>
            <Text style={styles.progress}>Question {questionIndex + 1} of {quiz.questions.length}</Text>
            <Text style={styles.question}>{currentQuestion.question}</Text>
            {currentQuestion.options.map((option, index) => {
              const selected = answers[questionIndex] === index;
              const answered = answers[questionIndex] != null;
              const isCorrect = index === currentQuestion.correctAnswer;
              return (
                <Pressable
                  key={`${questionIndex}-${index}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => chooseAnswer(index)}
                  style={[
                    styles.option,
                    selected && (isCorrect ? styles.correctOption : styles.wrongOption),
                    answered && isCorrect && styles.correctOption,
                  ]}
                >
                  <Text style={styles.optionText}>{option}</Text>
                </Pressable>
              );
            })}
            {answers[questionIndex] != null ? (
              <Text style={styles.explanation}>{currentQuestion.explanation}</Text>
            ) : null}
            <Pressable accessibilityRole="button" onPress={nextQuestion} style={styles.nextButton}>
              <Text style={styles.nextText}>{questionIndex === quiz.questions.length - 1 ? "See score" : "Next question"}</Text>
            </Pressable>
          </View>
        ) : null}

        {quizFinished ? (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>Quiz complete</Text>
            <Text style={styles.score}>{score} / {quiz.questions.length}</Text>
            <Text style={styles.resultText}>Review the explanations, then try another quiz to keep practising.</Text>
            <Pressable accessibilityRole="button" onPress={submit} style={styles.nextButton}>
              <Text style={styles.nextText}>Try another quiz</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 20, paddingBottom: 32 },
  modeTabs: { flexDirection: "row", backgroundColor: "#eeedff", borderRadius: 13, padding: 4, marginBottom: 18 },
  modeTab: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 39, borderRadius: 10 },
  activeModeTab: { backgroundColor: colors.surface },
  modeText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  activeModeText: { color: colors.primary },
  label: { color: colors.text, fontSize: 12, fontWeight: "800", marginBottom: 7 },
  input: { minHeight: 88, maxHeight: 180, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface, padding: 13, color: colors.text, fontSize: 13, textAlignVertical: "top", marginBottom: 14 },
  optionalInput: { minHeight: 66 },
  studyInput: { minHeight: 160 },
  privacy: { color: colors.muted, fontSize: 10, lineHeight: 15, marginBottom: 11 },
  primary: { minHeight: 48, borderRadius: 13, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  disabled: { opacity: 0.7 },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 11, padding: 11, marginTop: 12, fontSize: 12, lineHeight: 18 },
  resultCard: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.surface, padding: 16, marginTop: 16 },
  resultTitle: { color: colors.text, fontSize: 15, fontWeight: "800", marginBottom: 10 },
  resultText: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  progress: { color: colors.primary, fontSize: 11, fontWeight: "800", marginBottom: 8 },
  question: { color: colors.text, fontSize: 15, fontWeight: "700", lineHeight: 21, marginBottom: 12 },
  option: { borderWidth: 1, borderColor: colors.border, borderRadius: 11, padding: 11, marginBottom: 8 },
  correctOption: { borderColor: colors.success, backgroundColor: "#eaf7f2" },
  wrongOption: { borderColor: colors.danger, backgroundColor: "#fff1f3" },
  optionText: { color: colors.text, fontSize: 12, lineHeight: 18 },
  explanation: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 4, marginBottom: 10 },
  nextButton: { minHeight: 43, borderRadius: 11, backgroundColor: "#eeedff", alignItems: "center", justifyContent: "center", marginTop: 12 },
  nextText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  score: { color: colors.primary, fontSize: 34, fontWeight: "900", marginBottom: 8 },
});
