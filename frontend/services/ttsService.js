import { Platform } from "react-native";

class TTSService {
  constructor() {
    this.speaking = false;
    this.paused = false;
    this.currentText = "";
    this.rate = 1.0;
  }

  isWebSpeechSupported() {
    return (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      "speechSynthesis" in window
    );
  }

  speak(text, { rate = 1.0, onStart, onDone, onError } = {}) {
    if (!text) return;
    this.stop();
    this.currentText = text;
    this.rate = rate;

    if (this.isWebSpeechSupported()) {
      try {
        const utterance = new window.SpeechSynthesisUtterance(text);
        utterance.rate = rate;
        utterance.pitch = 1.0;

        utterance.onstart = () => {
          this.speaking = true;
          this.paused = false;
          onStart?.();
        };

        utterance.onend = () => {
          this.speaking = false;
          this.paused = false;
          onDone?.();
        };

        utterance.onerror = (e) => {
          this.speaking = false;
          this.paused = false;
          onError?.(e);
        };

        window.speechSynthesis.speak(utterance);
        return;
      } catch (err) {
        console.log("Web Speech error:", err);
      }
    }

    // Fallback simulation for React Native if expo-speech isn't pre-bundled in Expo Go
    this.speaking = true;
    this.paused = false;
    onStart?.();

    // Approximate duration based on word count & rate (average 150 words per minute)
    const wordCount = text.split(/\s+/).length;
    const durationMs = Math.max(3000, Math.min(25000, (wordCount / (150 * rate)) * 60 * 1000));

    this.timer = setTimeout(() => {
      this.speaking = false;
      this.paused = false;
      onDone?.();
    }, durationMs);
  }

  pause() {
    if (this.isWebSpeechSupported() && this.speaking) {
      window.speechSynthesis.pause();
    }
    this.paused = true;
  }

  resume() {
    if (this.isWebSpeechSupported() && this.paused) {
      window.speechSynthesis.resume();
    }
    this.paused = false;
  }

  stop() {
    if (this.isWebSpeechSupported()) {
      window.speechSynthesis.cancel();
    }
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.speaking = false;
    this.paused = false;
  }

  isSpeaking() {
    return this.speaking;
  }

  isPaused() {
    return this.paused;
  }
}

export const ttsService = new TTSService();
export default ttsService;
