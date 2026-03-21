/**
 * App — main controller wiring UI, Reader engine, FileLoader, and Storage.
 */
(function () {
  'use strict';

  // --- DOM Elements ---
  const $ = (sel) => document.querySelector(sel);
  const inputPanel = $('#input-panel');
  const readerPanel = $('#reader-panel');
  const wordDisplay = $('#word-display');
  const progressFill = $('#progress-fill');
  const speedSlider = $('#speed-slider');
  const speedValue = $('#speed-value');
  const fontSlider = $('#font-slider');
  const fontValue = $('#font-value');
  const wordCounter = $('#word-counter');
  const timeRemaining = $('#time-remaining');
  const btnPlay = $('#btn-play');
  const btnPrev = $('#btn-prev');
  const btnNext = $('#btn-next');
  const btnRestart = $('#btn-restart');
  const btnBackInput = $('#btn-back-input');
  const btnBookmark = $('#btn-bookmark');
  const btnTheme = $('#btn-theme');
  const btnStats = $('#btn-stats');
  const statsModal = $('#stats-modal');
  const btnCloseStats = $('#btn-close-stats');
  const btnClearStats = $('#btn-clear-stats');
  const fileInput = $('#file-input');
  const fileDrop = $('#file-drop');
  const btnLoadPaste = $('#btn-load-paste');
  const pasteArea = $('#paste-area');
  const btnLoadUrl = $('#btn-load-url');
  const urlInput = $('#url-input');
  const savedSessionsDiv = $('#saved-sessions');
  const sessionsList = $('#sessions-list');

  let currentSessionId = null;
  let currentTitle = '';

  // --- Init ---
  function init() {
    loadPreferences();
    setupTabs();
    setupFileInput();
    setupReaderCallbacks();
    setupControls();
    setupKeyboard();
    setupTheme();
    setupStats();
    renderSavedSessions();
  }

  // --- Preferences ---
  function loadPreferences() {
    const prefs = Storage.getPrefs();
    document.body.setAttribute('data-theme', prefs.theme);
    speedSlider.value = prefs.speed;
    speedValue.textContent = prefs.speed + ' WPM';
    fontSlider.value = prefs.fontSize;
    fontValue.textContent = prefs.fontSize + 'px';
    wordDisplay.style.fontSize = prefs.fontSize + 'px';
    Reader.setSpeed(prefs.speed);
    updateThemeIcon(prefs.theme);
  }

  function saveCurrentPrefs() {
    Storage.savePrefs({
      theme: document.body.getAttribute('data-theme'),
      speed: parseInt(speedSlider.value),
      fontSize: parseInt(fontSlider.value),
    });
  }

  // --- Tabs ---
  function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
      });
    });
  }

  // --- File Input ---
  function setupFileInput() {
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      await handleFile(file);
    });

    // Drag & drop
    fileDrop.addEventListener('dragover', (e) => {
      e.preventDefault();
      fileDrop.classList.add('dragover');
    });
    fileDrop.addEventListener('dragleave', () => {
      fileDrop.classList.remove('dragover');
    });
    fileDrop.addEventListener('drop', async (e) => {
      e.preventDefault();
      fileDrop.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file) await handleFile(file);
    });

    // Paste
    btnLoadPaste.addEventListener('click', () => {
      const text = pasteArea.value.trim();
      if (!text) {
        showToast('Incolla del testo prima di procedere');
        return;
      }
      loadText(text, 'Testo incollato');
    });

    // URL
    btnLoadUrl.addEventListener('click', async () => {
      const url = urlInput.value.trim();
      if (!url) {
        showToast('Inserisci un URL');
        return;
      }
      btnLoadUrl.disabled = true;
      btnLoadUrl.textContent = 'Caricamento...';
      try {
        const text = await FileLoader.loadUrl(url);
        loadText(text, truncate(url, 40));
      } catch (err) {
        showToast(err.message);
      } finally {
        btnLoadUrl.disabled = false;
        btnLoadUrl.textContent = 'Carica da URL';
      }
    });
  }

  async function handleFile(file) {
    try {
      showToast('Caricamento...');
      const text = await FileLoader.loadFile(file);
      loadText(text, file.name);
    } catch (err) {
      showToast(err.message);
    }
  }

  function loadText(text, title) {
    Reader.load(text);
    currentTitle = title || 'Senza titolo';
    currentSessionId = Storage.generateId();

    const count = Reader.getWordCount();
    if (count === 0) {
      showToast('Nessuna parola trovata nel testo');
      return;
    }

    showToast(`${count} parole caricate`);
    showReader();
  }

  // --- Reader Callbacks ---
  function setupReaderCallbacks() {
    Reader.onWordChange = (data) => {
      wordDisplay.innerHTML = data.html;
      progressFill.style.width = data.progress + '%';
      wordCounter.textContent = `${data.index + 1} / ${data.total}`;
      timeRemaining.textContent = formatTime(data.remainingSeconds);
    };

    Reader.onStateChange = (state) => {
      if (state.isPlaying) {
        btnPlay.innerHTML = '&#9646;&#9646;';
        btnPlay.classList.add('playing');
      } else {
        btnPlay.innerHTML = '&#9654;';
        btnPlay.classList.remove('playing');
      }
    };

    Reader.onComplete = (sessionData) => {
      Storage.addSession(sessionData.wordsRead, sessionData.durationMs, sessionData.wpm);
      showToast('Lettura completata!');
    };
  }

  // --- Controls ---
  function setupControls() {
    btnPlay.addEventListener('click', () => Reader.toggle());
    btnPrev.addEventListener('click', () => Reader.prev());
    btnNext.addEventListener('click', () => Reader.next());
    btnRestart.addEventListener('click', () => Reader.restart());

    btnBackInput.addEventListener('click', () => {
      Reader.stop();
      // Auto-save progress
      autoSaveSession();
      showInput();
    });

    speedSlider.addEventListener('input', () => {
      const val = parseInt(speedSlider.value);
      speedValue.textContent = val + ' WPM';
      Reader.setSpeed(val);
      saveCurrentPrefs();
    });

    fontSlider.addEventListener('input', () => {
      const val = parseInt(fontSlider.value);
      fontValue.textContent = val + 'px';
      wordDisplay.style.fontSize = val + 'px';
      saveCurrentPrefs();
    });

    btnBookmark.addEventListener('click', () => {
      saveBookmark();
      btnBookmark.classList.add('bookmarked');
      showToast('Segnalibro salvato');
    });
  }

  // --- Keyboard shortcuts ---
  function setupKeyboard() {
    document.addEventListener('keydown', (e) => {
      if (readerPanel.style.display === 'none') return;
      // Ignore if typing in an input
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          Reader.toggle();
          break;
        case 'ArrowLeft':
          Reader.prev();
          break;
        case 'ArrowRight':
          Reader.next();
          break;
        case 'ArrowUp':
          e.preventDefault();
          speedSlider.value = Math.min(1200, parseInt(speedSlider.value) + 25);
          speedSlider.dispatchEvent(new Event('input'));
          break;
        case 'ArrowDown':
          e.preventDefault();
          speedSlider.value = Math.max(100, parseInt(speedSlider.value) - 25);
          speedSlider.dispatchEvent(new Event('input'));
          break;
        case 'KeyR':
          Reader.restart();
          break;
        case 'KeyB':
          btnBookmark.click();
          break;
      }
    });
  }

  // --- Theme ---
  function setupTheme() {
    btnTheme.addEventListener('click', () => {
      const current = document.body.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.body.setAttribute('data-theme', next);
      updateThemeIcon(next);
      saveCurrentPrefs();
    });
  }

  function updateThemeIcon(theme) {
    const icon = btnTheme.querySelector('.theme-icon');
    icon.textContent = theme === 'dark' ? '\u263E' : '\u2600';
  }

  // --- Stats ---
  function setupStats() {
    btnStats.addEventListener('click', () => {
      renderStats();
      statsModal.style.display = 'flex';
    });

    btnCloseStats.addEventListener('click', () => {
      statsModal.style.display = 'none';
    });

    statsModal.addEventListener('click', (e) => {
      if (e.target === statsModal) statsModal.style.display = 'none';
    });

    btnClearStats.addEventListener('click', () => {
      Storage.clearStats();
      renderStats();
      showToast('Statistiche cancellate');
    });
  }

  function renderStats() {
    const stats = Storage.getStats();
    $('#stat-sessions').textContent = stats.totalSessions;
    $('#stat-words').textContent = stats.totalWords.toLocaleString('it-IT');

    const totalMin = Math.round(stats.totalTimeMs / 60000);
    if (totalMin < 60) {
      $('#stat-time').textContent = totalMin + 'm';
    } else {
      const h = Math.floor(totalMin / 60);
      const m = totalMin % 60;
      $('#stat-time').textContent = `${h}h ${m}m`;
    }

    const avgWpm = stats.wpmSamples.length > 0
      ? Math.round(stats.wpmSamples.reduce((a, b) => a + b, 0) / stats.wpmSamples.length)
      : 0;
    $('#stat-avg-wpm').textContent = avgWpm;
  }

  // --- Saved Sessions (Bookmarks) ---
  function saveBookmark() {
    Storage.saveSession({
      id: currentSessionId,
      title: currentTitle,
      wordIndex: Reader.getCurrentIndex(),
      totalWords: Reader.getWordCount(),
      speed: parseInt(speedSlider.value),
      fontSize: parseInt(fontSlider.value),
      date: new Date().toISOString(),
    });
    renderSavedSessions();
  }

  function autoSaveSession() {
    if (Reader.getWordCount() > 0 && Reader.getCurrentIndex() > 0) {
      saveBookmark();
    }
  }

  function renderSavedSessions() {
    const sessions = Storage.getSessions();
    if (sessions.length === 0) {
      savedSessionsDiv.style.display = 'none';
      return;
    }
    savedSessionsDiv.style.display = 'block';
    sessionsList.innerHTML = sessions.map(s => {
      const pct = Math.round((s.wordIndex / s.totalWords) * 100);
      const date = new Date(s.date).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
      return `
        <div class="session-item" data-id="${s.id}">
          <div class="session-info">
            <div class="session-title">${escapeHtml(s.title)}</div>
            <div class="session-meta">${pct}% &middot; ${s.speed} WPM &middot; ${date}</div>
          </div>
          <button class="session-delete" data-delete="${s.id}" title="Elimina">&times;</button>
        </div>
      `;
    }).join('');

    // Click to resume
    sessionsList.querySelectorAll('.session-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.classList.contains('session-delete')) return;
        const id = item.dataset.id;
        // We can only resume if we still have the text — for now show a toast
        showToast('Ricarica lo stesso testo per riprendere da questo punto');
      });
    });

    // Delete
    sessionsList.querySelectorAll('.session-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        Storage.deleteSession(btn.dataset.delete);
        renderSavedSessions();
        showToast('Sessione eliminata');
      });
    });
  }

  // --- Navigation ---
  function showReader() {
    inputPanel.style.display = 'none';
    readerPanel.style.display = 'block';
    btnBookmark.classList.remove('bookmarked');
  }

  function showInput() {
    readerPanel.style.display = 'none';
    inputPanel.style.display = 'block';
    renderSavedSessions();
  }

  // --- Utilities ---
  function formatTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) return '--:--';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  function truncate(str, max) {
    return str.length > max ? str.slice(0, max) + '...' : str;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function showToast(message) {
    // Remove existing toasts
    document.querySelectorAll('.toast').forEach(t => t.remove());
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  }

  // --- Boot ---
  init();
})();
