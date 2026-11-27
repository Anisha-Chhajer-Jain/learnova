import api from './api';
import { storage } from '../utils/storage';

const QUIZZES_KEY = 'learnova_local_quizzes';
const ATTEMPTS_KEY = 'learnova_local_quiz_attempts';
const FLASHCARDS_KEY = 'learnova_local_flashcards';
const REVISIONS_KEY = 'learnova_local_revisions';

export const quizService = {
  // Quizzes & Attempts
  async getQuizzes(userId) {
    try {
      const res = await api.get('/quizzes', { params: { userId } });
      if (res.data?.quizzes?.length) return res.data.quizzes;
    } catch {}
    const raw = await storage.getItem(QUIZZES_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  async saveQuiz(quizData) {
    try {
      const res = await api.post('/quizzes', quizData);
      if (res.data?.quiz) return res.data.quiz;
    } catch {}
    const list = await this.getQuizzes(quizData.userId);
    const newQ = { _id: `quiz_${Date.now()}`, id: `quiz_${Date.now()}`, createdAt: new Date().toISOString(), ...quizData };
    list.unshift(newQ);
    await storage.setItem(QUIZZES_KEY, JSON.stringify(list));
    return newQ;
  },

  async recordAttempt(attemptData) {
    try {
      const res = await api.post('/quizzes/attempt', attemptData);
      if (res.data?.attempt) return res.data.attempt;
    } catch {}
    const raw = await storage.getItem(ATTEMPTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const newAttempt = {
      _id: `att_${Date.now()}`,
      id: `att_${Date.now()}`,
      accuracy: attemptData.totalQuestions > 0 ? Math.round((attemptData.score / attemptData.totalQuestions) * 100) : 0,
      createdAt: new Date().toISOString(),
      ...attemptData,
    };
    list.unshift(newAttempt);
    await storage.setItem(ATTEMPTS_KEY, JSON.stringify(list));
    return newAttempt;
  },

  async getAttemptHistory(userId) {
    try {
      const res = await api.get('/quizzes/history', { params: { userId } });
      if (res.data?.attempts?.length) return res.data.attempts;
    } catch {}
    const raw = await storage.getItem(ATTEMPTS_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  // Flashcards
  async getFlashcardDecks(userId) {
    try {
      const res = await api.get('/flashcards', { params: { userId } });
      if (res.data?.decks?.length) return res.data.decks;
    } catch {}
    const raw = await storage.getItem(FLASHCARDS_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  async saveFlashcardDeck(deckData) {
    try {
      const res = await api.post('/flashcards', deckData);
      if (res.data?.deck) return res.data.deck;
    } catch {}
    const list = await this.getFlashcardDecks(deckData.userId);
    const newDeck = { _id: `deck_${Date.now()}`, id: `deck_${Date.now()}`, ...deckData };
    list.unshift(newDeck);
    await storage.setItem(FLASHCARDS_KEY, JSON.stringify(list));
    return newDeck;
  },

  // Smart Revision
  async getRevisions(userId) {
    try {
      const res = await api.get('/revision', { params: { userId } });
      if (res.data?.revisions?.length) return res.data.revisions;
    } catch {}
    const raw = await storage.getItem(REVISIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  async scheduleRevision(revisionData) {
    try {
      const res = await api.post('/revision', revisionData);
      if (res.data?.revision) return res.data.revision;
    } catch {}
    const list = await this.getRevisions(revisionData.userId);
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + (revisionData.intervalDays || 1));
    const newRev = {
      _id: `rev_${Date.now()}`,
      id: `rev_${Date.now()}`,
      intervalDays: revisionData.intervalDays || 1,
      repetitionCount: 1,
      lastRevised: new Date().toISOString(),
      nextRevisionDate: nextDate.toISOString(),
      status: 'understood',
      ...revisionData,
    };
    list.push(newRev);
    await storage.setItem(REVISIONS_KEY, JSON.stringify(list));
    return newRev;
  },

  async reviewRevision(id, performance) {
    try {
      const res = await api.post(`/revision/${id}/review`, { performance });
      if (res.data?.revision) return res.data.revision;
    } catch {}
    const list = await this.getRevisions();
    const item = list.find((r) => r._id === id || r.id === id);
    if (item) {
      item.status = performance;
      item.repetitionCount = (item.repetitionCount || 1) + 1;
      item.intervalDays = performance === 'needs_practice' ? 1 : Math.min(30, Math.round(item.intervalDays * 2.2));
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + item.intervalDays);
      item.nextRevisionDate = nextDate.toISOString();
      await storage.setItem(REVISIONS_KEY, JSON.stringify(list));
      return item;
    }
  },
};

export default quizService;
