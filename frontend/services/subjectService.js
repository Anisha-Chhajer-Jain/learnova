import api from './api';
import { storage } from '../utils/storage';

const SUBJECTS_KEY = 'learnova_local_subjects';
const BOOKMARKS_KEY = 'learnova_local_bookmarks';
const DOCUMENTS_KEY = 'learnova_local_documents';

const DEFAULT_SUBJECTS = [
  { _id: 'sub_1', id: 'sub_1', name: 'Computer Science', color: '#6d5ce8', icon: 'laptop-code', notesCount: 8 },
  { _id: 'sub_2', id: 'sub_2', name: 'Mathematics', color: '#4285f4', icon: 'square-root-alt', notesCount: 5 },
  { _id: 'sub_3', id: 'sub_3', name: 'Physics', color: '#168a68', icon: 'atom', notesCount: 3 },
  { _id: 'sub_4', id: 'sub_4', name: 'Artificial Intelligence', color: '#8b5cf6', icon: 'brain', notesCount: 6 },
  { _id: 'sub_5', id: 'sub_5', name: 'General Studies', color: '#f59e0b', icon: 'book', notesCount: 4 },
];

const DEFAULT_BOOKMARKS = [
  { _id: 'bm_1', id: 'bm_1', title: 'MIT OpenCourseWare - Algorithms', url: 'https://ocw.mit.edu', subject: 'Computer Science', description: 'Complete video lectures and lecture notes.' },
  { _id: 'bm_2', id: 'bm_2', title: 'Khan Academy - Multivariable Calculus', url: 'https://khanacademy.org', subject: 'Mathematics', description: 'Gradients, divergence and surface integrals.' },
  { _id: 'bm_3', id: 'bm_3', title: 'Stanford CS229 Machine Learning', url: 'https://cs229.stanford.edu', subject: 'Artificial Intelligence', description: 'Course notes on Supervised & Unsupervised learning.' },
];

const DEFAULT_DOCUMENTS = [
  { _id: 'doc_1', id: 'doc_1', title: 'Algorithms & Data Structures Cheatsheet.pdf', fileUrl: 'https://example.com/algo.pdf', fileSize: '2.4 MB', fileType: 'pdf', subject: 'Computer Science', createdAt: new Date().toISOString() },
  { _id: 'doc_2', id: 'doc_2', title: 'Calculus Formulas & Identities.pdf', fileUrl: 'https://example.com/calc.pdf', fileSize: '1.1 MB', fileType: 'pdf', subject: 'Mathematics', createdAt: new Date().toISOString() },
];

export const subjectService = {
  // Subjects
  async getSubjects(userId) {
    try {
      const res = await api.get('/subjects', { params: { userId } });
      if (res.data?.subjects?.length) return res.data.subjects;
    } catch {}
    const raw = await storage.getItem(SUBJECTS_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_SUBJECTS;
  },

  async createSubject(subjectData) {
    try {
      const res = await api.post('/subjects', subjectData);
      if (res.data?.subject) return res.data.subject;
    } catch {}
    const list = await this.getSubjects(subjectData.userId);
    const newSub = {
      _id: `sub_${Date.now()}`,
      id: `sub_${Date.now()}`,
      notesCount: 0,
      ...subjectData,
    };
    list.push(newSub);
    await storage.setItem(SUBJECTS_KEY, JSON.stringify(list));
    return newSub;
  },

  async deleteSubject(id) {
    try {
      await api.delete(`/subjects/${id}`);
    } catch {}
    const list = await this.getSubjects();
    const updated = list.filter((s) => s._id !== id && s.id !== id);
    await storage.setItem(SUBJECTS_KEY, JSON.stringify(updated));
  },

  // Bookmarks
  async getBookmarks(userId) {
    try {
      const res = await api.get('/bookmarks', { params: { userId } });
      if (res.data?.bookmarks?.length) return res.data.bookmarks;
    } catch {}
    const raw = await storage.getItem(BOOKMARKS_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_BOOKMARKS;
  },

  async createBookmark(data) {
    try {
      const res = await api.post('/bookmarks', data);
      if (res.data?.bookmark) return res.data.bookmark;
    } catch {}
    const list = await this.getBookmarks(data.userId);
    const newBm = { _id: `bm_${Date.now()}`, id: `bm_${Date.now()}`, ...data };
    list.unshift(newBm);
    await storage.setItem(BOOKMARKS_KEY, JSON.stringify(list));
    return newBm;
  },

  async deleteBookmark(id) {
    try {
      await api.delete(`/bookmarks/${id}`);
    } catch {}
    const list = await this.getBookmarks();
    const updated = list.filter((b) => b._id !== id && b.id !== id);
    await storage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
  },

  // PDF Library Documents
  async getDocuments(userId) {
    try {
      const res = await api.get('/documents', { params: { userId } });
      if (res.data?.documents?.length) return res.data.documents;
    } catch {}
    const raw = await storage.getItem(DOCUMENTS_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_DOCUMENTS;
  },

  async saveDocument(data) {
    try {
      const res = await api.post('/documents', data);
      if (res.data?.document) return res.data.document;
    } catch {}
    const list = await this.getDocuments(data.userId);
    const newDoc = { _id: `doc_${Date.now()}`, id: `doc_${Date.now()}`, createdAt: new Date().toISOString(), ...data };
    list.unshift(newDoc);
    await storage.setItem(DOCUMENTS_KEY, JSON.stringify(list));
    return newDoc;
  },

  async deleteDocument(id) {
    try {
      await api.delete(`/documents/${id}`);
    } catch {}
    const list = await this.getDocuments();
    const updated = list.filter((d) => d._id !== id && d.id !== id);
    await storage.setItem(DOCUMENTS_KEY, JSON.stringify(updated));
  },
};

export default subjectService;
