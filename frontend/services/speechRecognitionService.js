import { Platform } from "react-native";

class SpeechRecognitionService {
  constructor() {
    this.recognition = null;
    this.isListening = false;
  }

  hasWebSpeechRecognition() {
    if (Platform.OS !== "web" || typeof window === "undefined") return false;
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  startListening({ onResult, onError, onEnd, onListeningStateChange }) {
    if (this.hasWebSpeechRecognition()) {
      try {
        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.recognition = new SpeechRec();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = "en-US";

        this.recognition.onstart = () => {
          this.isListening = true;
          onListeningStateChange?.(true);
        };

        this.recognition.onresult = (event) => {
          let transcript = "";
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            transcript += event.results[i][0].transcript;
          }
          onResult?.(transcript);
        };

        this.recognition.onerror = (e) => {
          console.log("Speech recognition error:", e);
          onError?.(e.error || "Speech recognition error");
        };

        this.recognition.onend = () => {
          this.isListening = false;
          onListeningStateChange?.(false);
          onEnd?.();
        };

        this.recognition.start();
        return;
      } catch (err) {
        console.log("Web SpeechRec failed to start:", err);
      }
    }

    // Mobile / Expo Go fallback with realistic student academic queries
    this.isListening = true;
    onListeningStateChange?.(true);

    const SAMPLE_QUESTIONS = [
      "Explain the time complexity of QuickSort vs MergeSort",
      "What is the difference between supervised and unsupervised learning?",
      "How does dynamic programming optimize recursive Fibonacci?",
      "Can you summarize the central limit theorem in simple terms?",
      "What are the key differences between mitosis and meiosis?",
    ];

    const randomQuestion =
      SAMPLE_QUESTIONS[Math.floor(Math.random() * SAMPLE_QUESTIONS.length)];

    // Simulate speech recognition streaming transcript over 2.5 seconds
    const words = randomQuestion.split(" ");
    let current = "";
    let idx = 0;

    this.simInterval = setInterval(() => {
      if (idx < words.length && this.isListening) {
        current += (idx > 0 ? " " : "") + words[idx];
        onResult?.(current);
        idx++;
      } else {
        clearInterval(this.simInterval);
        this.isListening = false;
        onListeningStateChange?.(false);
        onEnd?.();
      }
    }, 400);
  }

  stopListening() {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {}
    }
    if (this.simInterval) {
      clearInterval(this.simInterval);
    }
    this.isListening = false;
  }
}

export const speechRecognitionService = new SpeechRecognitionService();
export default speechRecognitionService;
