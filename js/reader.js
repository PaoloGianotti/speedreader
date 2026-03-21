/**
 * RSVP Reader engine — displays words one at a time with the central letter highlighted.
 */
const Reader = (() => {
  let words = [];
  let currentIndex = 0;
  let isPlaying = false;
  let timer = null;
  let wpm = 300;
  let sessionStartTime = null;
  let wordsReadThisSession = 0;

  // Callbacks
  let onWordChange = null;
  let onStateChange = null;
  let onComplete = null;

  function load(text) {
    words = text
      .replace(/[\r\n]+/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 0);
    currentIndex = 0;
    wordsReadThisSession = 0;
    sessionStartTime = null;
    stop();
    fireWordChange();
  }

  function getWordCount() {
    return words.length;
  }

  function getCurrentIndex() {
    return currentIndex;
  }

  function setIndex(idx) {
    currentIndex = Math.max(0, Math.min(idx, words.length - 1));
    fireWordChange();
  }

  function setSpeed(newWpm) {
    wpm = newWpm;
    if (isPlaying) {
      clearTimeout(timer);
      scheduleNext();
    }
  }

  /**
   * Find the "optimal recognition point" (ORP) — the central letter.
   * For short words the center character, biased slightly left for longer words.
   */
  function getORPIndex(word) {
    const len = word.length;
    if (len <= 1) return 0;
    if (len <= 3) return 1;
    if (len <= 5) return 2;
    if (len <= 9) return Math.floor(len / 2) - 1;
    return Math.floor(len / 2);
  }

  /**
   * Return HTML for the current word with the central letter wrapped in a span.
   */
  function renderWord(word) {
    if (!word) return '';
    const orp = getORPIndex(word);
    const before = word.slice(0, orp);
    const center = word[orp];
    const after = word.slice(orp + 1);
    return `${escapeHtml(before)}<span class="char-highlight">${escapeHtml(center)}</span>${escapeHtml(after)}`;
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /**
   * Calculate delay for current word.
   * Longer words and words ending in punctuation get slightly longer display time.
   */
  function getDelay() {
    const baseDelay = 60000 / wpm;
    const word = words[currentIndex] || '';
    let multiplier = 1;
    if (word.length > 8) multiplier += 0.3;
    if (/[.!?;]$/.test(word)) multiplier += 0.6;
    if (/[,:]$/.test(word)) multiplier += 0.3;
    return baseDelay * multiplier;
  }

  function play() {
    if (words.length === 0) return;
    if (currentIndex >= words.length) {
      currentIndex = 0;
    }
    isPlaying = true;
    if (!sessionStartTime) sessionStartTime = Date.now();
    fireStateChange();
    scheduleNext();
  }

  function pause() {
    isPlaying = false;
    clearTimeout(timer);
    fireStateChange();
  }

  function toggle() {
    if (isPlaying) pause();
    else play();
  }

  function stop() {
    isPlaying = false;
    clearTimeout(timer);
    fireStateChange();
  }

  function next() {
    if (currentIndex < words.length - 1) {
      currentIndex++;
      fireWordChange();
    }
  }

  function prev() {
    if (currentIndex > 0) {
      currentIndex--;
      fireWordChange();
    }
  }

  function restart() {
    stop();
    currentIndex = 0;
    wordsReadThisSession = 0;
    sessionStartTime = null;
    fireWordChange();
  }

  function scheduleNext() {
    if (!isPlaying) return;
    fireWordChange();
    wordsReadThisSession++;

    if (currentIndex >= words.length - 1) {
      isPlaying = false;
      fireStateChange();
      if (onComplete) onComplete(getSessionData());
      return;
    }

    timer = setTimeout(() => {
      currentIndex++;
      scheduleNext();
    }, getDelay());
  }

  function getSessionData() {
    const duration = sessionStartTime ? Date.now() - sessionStartTime : 0;
    return {
      wordsRead: wordsReadThisSession,
      durationMs: duration,
      wpm: wpm,
    };
  }

  function getRemainingTime() {
    const remaining = words.length - currentIndex;
    const seconds = (remaining / wpm) * 60;
    return seconds;
  }

  function fireWordChange() {
    if (onWordChange) {
      onWordChange({
        word: words[currentIndex] || '',
        html: renderWord(words[currentIndex] || ''),
        index: currentIndex,
        total: words.length,
        progress: words.length > 0 ? (currentIndex / (words.length - 1)) * 100 : 0,
        remainingSeconds: getRemainingTime(),
      });
    }
  }

  function fireStateChange() {
    if (onStateChange) {
      onStateChange({ isPlaying });
    }
  }

  return {
    load,
    play, pause, toggle, stop,
    next, prev, restart,
    setSpeed, setIndex,
    getWordCount, getCurrentIndex,
    getSessionData,
    set onWordChange(fn) { onWordChange = fn; },
    set onStateChange(fn) { onStateChange = fn; },
    set onComplete(fn) { onComplete = fn; },
  };
})();
