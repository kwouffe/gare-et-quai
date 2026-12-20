/**
 * Persistance locale (localStorage) pour Gare & Quai :
 * - Progression des 5 Services (étoiles et meilleurs scores)
 * - Sauvegarde automatique de la partie en cours
 * - Préférence sonore
 */

const PROGRESS_KEY = 'gare_et_quai_progress_v1';
const AUTOSAVE_KEY = 'gare_et_quai_autosave_v1';
const SETTINGS_KEY = 'gare_et_quai_settings_v1';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveServiceResult(serviceId, { stars, score, mode }) {
  try {
    const progress = loadProgress();
    const prev = progress[serviceId] || { stars: 0, bestScore: 0, wins: 0 };
    progress[serviceId] = {
      stars: Math.max(prev.stars, stars),
      bestScore: Math.max(prev.bestScore, score),
      wins: prev.wins + 1,
      lastMode: mode,
    };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return progress;
  } catch {
    return {};
  }
}

export function saveActiveGame(state) {
  try {
    if (!state || state.status !== 'playing') {
      localStorage.removeItem(AUTOSAVE_KEY);
      return;
    }
    // Ne pas stocker l'historique undo trop volumineux dans localStorage
    const compact = { ...state, undoStack: [] };
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore quota errors
  }
}

export function loadActiveGame() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.status === 'playing' && Array.isArray(parsed.players)) {
      parsed.undoStack = [];
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearActiveGame() {
  try {
    localStorage.removeItem(AUTOSAVE_KEY);
  } catch {
    // Ignore
  }
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? JSON.parse(raw) : { sound: true };
  } catch {
    return { sound: true };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}
