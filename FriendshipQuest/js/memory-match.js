/* ==========================================================================
   FRIENDSHIP QUEST — Level 1: Memory Match Game Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const access = await window.FQProgress.ensureLevelAccess(1);
  if (!access) return;

  const { client } = access;

  const CARD_TYPES = [
    { id: 'hearts', icon: '💗', label: 'Hearts', bg: '#fff0f6' },
    { id: 'stars', icon: '⭐', label: 'Stars', bg: '#fff8de' },
    { id: 'flowers', icon: '🌸', label: 'Flowers', bg: '#ffeff8' },
    { id: 'envelopes', icon: '💌', label: 'Letters', bg: '#fff3e8' },
    { id: 'characters', icon: '🧸', label: 'Besties', bg: '#f3edff' },
    { id: 'bracelets', icon: '📿', label: 'Bracelet', bg: '#eaf6ff' },
    { id: 'clouds', icon: '☁️', label: 'Clouds', bg: '#eff8ff' },
    { id: 'butterfly', icon: '🦋', label: 'Wishes', bg: '#f0eaff' }
  ];

  const gridEl = document.getElementById('memoryGrid');
  const movesEl = document.getElementById('movesCount');
  const pairsEl = document.getElementById('pairsCount');
  const timerEl = document.getElementById('timerDisplay');
  const restartBtn = document.getElementById('restartBtn');
  const victoryOverlay = document.getElementById('victoryOverlay');
  const saveStatusEl = document.getElementById('saveStatus');
  const replayBtn = document.getElementById('replayBtn');

  let sessionId = null;
  let deck = [];
  let flipped = [];
  let matchedCount = 0;
  let moves = 0;
  let seconds = 0;
  let timerHandle = null;
  let lockBoard = false;
  let startedTimer = false;
  let won = false;

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function startTimer() {
    if (startedTimer) return;
    startedTimer = true;
    timerHandle = setInterval(() => {
      seconds += 1;
      timerEl.textContent = formatTime(seconds);
    }, 1000);
  }

  function stopTimer() {
    clearInterval(timerHandle);
    timerHandle = null;
  }

  async function initSession() {
    try {
      const session = await window.FQProgress.startSession(client, 1);
      sessionId = session.session_id;
    } catch (err) {
      window.FQUI.toast(err.message || 'Could not start game session.');
    }
  }

  function renderDeck() {
    gridEl.innerHTML = '';
    deck.forEach((card, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mem-card';
      btn.dataset.index = String(index);
      btn.dataset.pair = card.id;
      btn.setAttribute('aria-label', 'Memory card face down');

      const back = document.createElement('span');
      back.className = 'mem-face mem-face-back';
      back.textContent = '✨';

      const front = document.createElement('span');
      front.className = 'mem-face mem-face-front';
      front.style.background = `linear-gradient(160deg, #ffffff 0%, ${card.bg} 100%)`;

      const sym = document.createElement('span');
      sym.className = 'mem-symbol';
      sym.textContent = card.icon;

      const lbl = document.createElement('span');
      lbl.className = 'mem-label';
      lbl.textContent = card.label;

      front.append(sym, lbl);
      btn.append(back, front);
      btn.addEventListener('click', () => onCardClick(btn, card));
      gridEl.appendChild(btn);
    });
  }

  function onCardClick(btn, card) {
    if (lockBoard || won) return;
    if (btn.classList.contains('is-flipped') || btn.classList.contains('is-matched')) return;

    startTimer();
    window.FQSound?.flip();
    btn.classList.add('is-flipped');
    btn.setAttribute('aria-label', card.label);
    flipped.push({ btn, card });

    if (flipped.length < 2) return;

    moves += 1;
    movesEl.textContent = String(moves);
    lockBoard = true;

    const [first, second] = flipped;
    if (first.card.id === second.card.id) {
      first.btn.classList.add('is-matched');
      second.btn.classList.add('is-matched');
      first.btn.disabled = true;
      second.btn.disabled = true;
      matchedCount += 1;
      pairsEl.textContent = `${matchedCount} / ${CARD_TYPES.length}`;
      flipped = [];
      lockBoard = false;
      window.FQSound?.match();

      if (matchedCount === CARD_TYPES.length) {
        handleVictory();
      }
    } else {
      window.FQSound?.mismatch();
      setTimeout(() => {
        first.btn.classList.add('is-mismatch');
        second.btn.classList.add('is-mismatch');
      }, 280);
      setTimeout(() => {
        first.btn.classList.remove('is-flipped', 'is-mismatch');
        second.btn.classList.remove('is-flipped', 'is-mismatch');
        first.btn.setAttribute('aria-label', 'Memory card face down');
        second.btn.setAttribute('aria-label', 'Memory card face down');
        flipped = [];
        lockBoard = false;
      }, 820);
    }
  }

  async function handleVictory() {
    won = true;
    stopTimer();
    window.FQSound?.victory();
    window.FQUI.celebrate(32);

    const score = Math.max(100, 1200 - moves * 22 - seconds * 4);
    document.getElementById('victoryStats').textContent =
      `Matched all 8 pairs in ${moves} moves and ${formatTime(seconds)}!`;

    victoryOverlay.classList.remove('hidden');
    saveStatusEl.textContent = 'Saving your Level 1 progress... ✨';

    try {
      if (!sessionId) {
        await initSession();
      }
      await window.FQProgress.completeLevel(client, {
        sessionId,
        levelNumber: 1,
        score,
        proof: {
          pairs_matched: CARD_TYPES.length,
          moves,
          seconds
        }
      });
      saveStatusEl.textContent = '✅ Saved! Level 2 (Dino Run) is now unlocked!';
    } catch (err) {
      saveStatusEl.textContent = `⚠️ ${err.message || 'Could not save progress. Please try again.'}`;
    }
  }

  async function resetGame() {
    stopTimer();
    won = false;
    lockBoard = false;
    startedTimer = false;
    flipped = [];
    matchedCount = 0;
    moves = 0;
    seconds = 0;
    movesEl.textContent = '0';
    pairsEl.textContent = `0 / ${CARD_TYPES.length}`;
    timerEl.textContent = '00:00';
    victoryOverlay.classList.add('hidden');
    deck = shuffle([...CARD_TYPES, ...CARD_TYPES]);
    renderDeck();
    await initSession();
  }

  restartBtn.addEventListener('click', () => {
    window.FQSound?.click();
    resetGame();
  });

  replayBtn.addEventListener('click', () => {
    window.FQSound?.click();
    resetGame();
  });

  await resetGame();
});
