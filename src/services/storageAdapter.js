/**
 * Storage Adapter Layer
 * Currently backed by localStorage for offline-capable persistence.
 * Replace the methods in this adapter with Firebase Firestore, Supabase,
 * or REST API calls to connect a remote backend without changing UI code.
 */

const STORAGE_PREFIX = 'maagic_admin_v1_';

export const storageAdapter = {
  get(key, fallback = null) {
    try {
      const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.error(`Storage read error for key "${key}":`, err);
      return fallback;
    }
  },

  set(key, value) {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error(`Storage write error for key "${key}":`, err);
      throw new Error('Local storage quota exceeded or unavailable.');
    }
  },

  remove(key) {
    try {
      window.localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
    } catch (err) {
      console.error(`Storage remove error for key "${key}":`, err);
    }
  },

  has(key) {
    try {
      return window.localStorage.getItem(`${STORAGE_PREFIX}${key}`) !== null;
    } catch {
      return false;
    }
  },
};
