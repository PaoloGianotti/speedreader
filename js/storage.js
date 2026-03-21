/**
 * Storage module — handles localStorage for stats, bookmarks, preferences.
 */
const Storage = (() => {
  const KEYS = {
    STATS: 'sr_stats',
    SESSIONS: 'sr_sessions',
    PREFS: 'sr_prefs',
  };

  // --- Preferences ---
  function getPrefs() {
    const raw = localStorage.getItem(KEYS.PREFS);
    return raw ? JSON.parse(raw) : {
      theme: 'dark',
      speed: 300,
      fontSize: 48,
    };
  }

  function savePrefs(prefs) {
    localStorage.setItem(KEYS.PREFS, JSON.stringify(prefs));
  }

  // --- Statistics ---
  function getStats() {
    const raw = localStorage.getItem(KEYS.STATS);
    return raw ? JSON.parse(raw) : {
      totalSessions: 0,
      totalWords: 0,
      totalTimeMs: 0,
      wpmSamples: [],
    };
  }

  function saveStats(stats) {
    localStorage.setItem(KEYS.STATS, JSON.stringify(stats));
  }

  function addSession(wordsRead, durationMs, wpm) {
    const stats = getStats();
    stats.totalSessions++;
    stats.totalWords += wordsRead;
    stats.totalTimeMs += durationMs;
    stats.wpmSamples.push(wpm);
    // Keep only last 100 samples
    if (stats.wpmSamples.length > 100) {
      stats.wpmSamples = stats.wpmSamples.slice(-100);
    }
    saveStats(stats);
  }

  function clearStats() {
    localStorage.removeItem(KEYS.STATS);
  }

  // --- Saved reading sessions (bookmarks) ---
  function getSessions() {
    const raw = localStorage.getItem(KEYS.SESSIONS);
    return raw ? JSON.parse(raw) : [];
  }

  function saveSession(session) {
    const sessions = getSessions();
    // Update if same id exists
    const idx = sessions.findIndex(s => s.id === session.id);
    if (idx >= 0) {
      sessions[idx] = session;
    } else {
      sessions.unshift(session);
    }
    // Keep max 20 sessions
    if (sessions.length > 20) sessions.length = 20;
    localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
  }

  function deleteSession(id) {
    const sessions = getSessions().filter(s => s.id !== id);
    localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  return {
    getPrefs, savePrefs,
    getStats, saveStats, addSession, clearStats,
    getSessions, saveSession, deleteSession,
    generateId,
  };
})();
