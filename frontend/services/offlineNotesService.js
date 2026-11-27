import { storage } from '../utils/storage';
import api from './api';

const OFFLINE_NOTES_KEY = 'learnova_offline_notes';
const PENDING_SYNC_KEY = 'learnova_pending_sync_notes';

export const offlineNotesService = {
  async getLocalNotes() {
    const raw = await storage.getItem(OFFLINE_NOTES_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  async cacheNotes(notes) {
    if (Array.isArray(notes)) {
      await storage.setItem(OFFLINE_NOTES_KEY, JSON.stringify(notes));
    }
  },

  async saveNoteOffline(noteData) {
    const localNotes = await this.getLocalNotes();
    const isEdit = Boolean(noteData._id || noteData.id);
    let updatedNote = null;

    if (isEdit) {
      const id = noteData._id || noteData.id;
      localNotes.forEach((n, idx) => {
        if (n._id === id || n.id === id) {
          localNotes[idx] = { ...n, ...noteData, updatedAt: new Date().toISOString() };
          updatedNote = localNotes[idx];
        }
      });
    } else {
      updatedNote = {
        _id: `offline_${Date.now()}`,
        id: `offline_${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isOfflineCreated: true,
        ...noteData,
      };
      localNotes.unshift(updatedNote);
    }

    await storage.setItem(OFFLINE_NOTES_KEY, JSON.stringify(localNotes));

    // Queue for sync
    const rawPending = await storage.getItem(PENDING_SYNC_KEY);
    const pendingList = rawPending ? JSON.parse(rawPending) : [];
    pendingList.push(updatedNote);
    await storage.setItem(PENDING_SYNC_KEY, JSON.stringify(pendingList));

    return updatedNote;
  },

  async syncPendingNotes() {
    try {
      const rawPending = await storage.getItem(PENDING_SYNC_KEY);
      if (!rawPending) return;
      const pendingList = JSON.parse(rawPending);
      if (!pendingList.length) return;

      const remaining = [];
      for (const note of pendingList) {
        try {
          if (note.isOfflineCreated) {
            const { _id, id, isOfflineCreated, ...body } = note;
            await api.post('/notes', body);
          } else if (note._id) {
            await api.put(`/notes/${note._id}`, note);
          }
        } catch {
          remaining.push(note);
        }
      }
      await storage.setItem(PENDING_SYNC_KEY, JSON.stringify(remaining));
    } catch {}
  },
};

export default offlineNotesService;
