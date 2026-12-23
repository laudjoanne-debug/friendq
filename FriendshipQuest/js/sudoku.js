/* ==========================================================================
   FRIENDSHIP QUEST — Level 4: 9x9 Sudoku Generator & Interactive Game Logic
   Verifies completion both locally and server-side in PostgreSQL RPC.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const access = await window.FQProgress.ensureLevelAccess(4);
  if (!access) return;

  const { client } = access;

  const boardEl = document.getElementById('sudokuBoard');
  const keypadEl = document.getElementById('sudokuKeypad');
  const hintsEl = document.getElementById('hintsVal');
  const mistakesEl = document.getElementById('mistakesVal');
  const timerEl = document.getElementById('timerVal');

  const eraseBtn = document.getElementById('eraseBtn');
  const hintBtn = document.getElementById('hintBtn');
  const restartBtn = document.getElementById('restartBtn');
  const newPuzzleBtn = document.getElementById('newPuzzleBtn');

  const victoryOverlay = document.getElementById('victoryOverlay');
  const saveStatusEl = document.getElementById('saveStatus');

  let sessionId = null;
  let solution = []; // 9x9 solved digits
  let initialPuzzle = []; // 9x9 givens (0 = empty)
  let current = []; // 9x9 player grid
  let selected = { r: -1, c: -1 };
  let hintsUsed = 0;
  let mistakes = 0;
  let seconds = 0;
  let timerHandle = null;
  let solved = false;
  const MAX_HINTS = 5;

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function isSafe(grid, r, c, num) {
    for (let i = 0; i < 9; i++) {
      if (grid[r][i] === num || grid[i][c] === num) return false;
    }
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        if (grid[br + dr][bc + dc] === num) return false;
      }
    }
    return true;
  }

  function fillSolvedGrid(grid) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] === 0) {
          for (const num of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
            if (isSafe(grid, r, c, num)) {
              grid[r][c] = num;
              if (fillSolvedGrid(grid)) return true;
              grid[r][c] = 0;
            }
          }
          return false;
        }
      }
    }
    return true;
  }

  function generatePuzzle(removals = 36) {
    const full = Array.from({ length: 9 }, () => Array(9).fill(0));
    fillSolvedGrid(full);
    const puzzle = full.map((row) => row.slice());

    const coords = shuffle(
      Array.from({ length: 81 }, (_, i) => [Math.floor(i / 9), i % 9])
    );
    let removed = 0;
    for (const [r, c] of coords) {
      if (removed >= removals) break;
      puzzle[r][c] = 0;
      removed += 1;
    }
    return { full, puzzle };
  }

  function cloneGrid(g) {
    return g.map((row) => row.slice());
  }

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function startTimer() {
    clearInterval(timerHandle);
    timerHandle = setInterval(() => {
      if (solved) return;
      seconds += 1;
      timerEl.textContent = formatTime(seconds);
    }, 1000);
  }

  async function initSession() {
    try {
      const s = await window.FQProgress.startSession(client, 4);
      sessionId = s.session_id;
    } catch (err) {
      window.FQUI.toast(err.message || 'Could not start game session.');
    }
  }

  function buildKeypad() {
    keypadEl.innerHTML = '';
    for (let n = 1; n <= 9; n++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'num-key';
      btn.textContent = String(n);
      btn.setAttribute('aria-label', `Place number ${n}`);
      btn.addEventListener('click', () => enterNumber(n));
      keypadEl.appendChild(btn);
    }
  }

  function renderBoard() {
    boardEl.innerHTML = '';
    const selVal =
      selected.r >= 0 && selected.c >= 0 ? current[selected.r][selected.c] : 0;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'sd-cell';
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);

        const val = current[r][c];
        const isGiven = initialPuzzle[r][c] !== 0;

        if (isGiven) cell.classList.add('is-given');
        if (val !== 0) cell.textContent = String(val);

        if (selected.r >= 0) {
          const sameBox =
            Math.floor(r / 3) === Math.floor(selected.r / 3) &&
            Math.floor(c / 3) === Math.floor(selected.c / 3);
          if (r === selected.r && c === selected.c) {
            cell.classList.add('is-selected');
          } else if (r === selected.r || c === selected.c || sameBox) {
            cell.classList.add('is-related');
          }
          if (selVal !== 0 && val === selVal && !(r === selected.r && c === selected.c)) {
            cell.classList.add('is-same');
          }
        }

        if (!isGiven && val !== 0 && val !== solution[r][c]) {
          cell.classList.add('is-error');
        }

        cell.setAttribute(
          'aria-label',
          `Row ${r + 1} Column ${c + 1}${val ? `, value ${val}` : ', empty'}`
        );

        cell.addEventListener('click', () => {
          selected = { r, c };
          window.FQSound?.click();
          renderBoard();
        });

        boardEl.appendChild(cell);
      }
    }
  }

  function boardToString(grid) {
    return grid.flat().join('');
  }

  function checkVictory() {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (current[r][c] === 0 || current[r][c] !== solution[r][c]) {
          return false;
        }
      }
    }
    return true;
  }

  function enterNumber(n) {
    if (solved || selected.r < 0) return;
    const { r, c } = selected;
    if (initialPuzzle[r][c] !== 0) return;

    current[r][c] = n;
    if (n !== solution[r][c]) {
      mistakes += 1;
      mistakesEl.textContent = String(mistakes);
      window.FQSound?.error();
    } else {
      window.FQSound?.place();
    }

    renderBoard();

    if (checkVictory()) {
      handleVictory();
    }
  }

  function eraseSelected() {
    if (solved || selected.r < 0) return;
    const { r, c } = selected;
    if (initialPuzzle[r][c] !== 0) return;
    current[r][c] = 0;
    window.FQSound?.click();
    renderBoard();
  }

  function giveHint() {
    if (solved) return;
    if (hintsUsed >= MAX_HINTS) {
      window.FQUI.toast(`You've used all ${MAX_HINTS} hints! You've got this! 💪`);
      return;
    }

    const empties = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (current[r][c] === 0 || current[r][c] !== solution[r][c]) {
          empties.push([r, c]);
        }
      }
    }
    if (!empties.length) return;

    // Prefer selected cell if it needs help
    let target = empties[0];
    if (
      selected.r >= 0 &&
      (current[selected.r][selected.c] === 0 ||
        current[selected.r][selected.c] !== solution[selected.r][selected.c])
    ) {
      target = [selected.r, selected.c];
    } else {
      target = empties[Math.floor(Math.random() * empties.length)];
    }

    const [tr, tc] = target;
    current[tr][tc] = solution[tr][tc];
    selected = { r: tr, c: tc };
    hintsUsed += 1;
    hintsEl.textContent = `${MAX_HINTS - hintsUsed} left`;
    window.FQSound?.match();
    renderBoard();

    if (checkVictory()) {
      handleVictory();
    }
  }

  async function handleVictory() {
    solved = true;
    clearInterval(timerHandle);
    window.FQSound?.victory();
    window.FQUI.celebrate(40);

    const score = Math.max(200, 2000 - mistakes * 60 - hintsUsed * 120 - seconds);
    victoryOverlay.classList.remove('hidden');
    saveStatusEl.textContent = 'Verifying your Sudoku & unlocking your Secret Letter... ✨';

    try {
      if (!sessionId) await initSession();
      await window.FQProgress.completeLevel(client, {
        sessionId,
        levelNumber: 4,
        score,
        proof: {
          board: boardToString(current),
          mistakes,
          hints_used: hintsUsed,
          seconds
        }
      });
      saveStatusEl.textContent = '✅ Verified! Your Secret Letter is finally unlocked! 💌';
    } catch (err) {
      saveStatusEl.textContent = `⚠️ ${err.message || 'Could not save completion.'}`;
    }
  }

  function restartPuzzle() {
    solved = false;
    current = cloneGrid(initialPuzzle);
    mistakes = 0;
    seconds = 0;
    selected = { r: -1, c: -1 };
    mistakesEl.textContent = '0';
    timerEl.textContent = '00:00';
    victoryOverlay.classList.add('hidden');
    renderBoard();
    startTimer();
  }

  async function startNewPuzzle() {
    const gen = generatePuzzle(34);
    solution = gen.full;
    initialPuzzle = gen.puzzle;
    hintsUsed = 0;
    hintsEl.textContent = `${MAX_HINTS} left`;
    restartPuzzle();
    await initSession();
  }

  eraseBtn.addEventListener('click', eraseSelected);
  hintBtn.addEventListener('click', giveHint);
  restartBtn.addEventListener('click', () => {
    window.FQSound?.click();
    restartPuzzle();
  });
  newPuzzleBtn.addEventListener('click', () => {
    window.FQSound?.click();
    startNewPuzzle();
  });

  // Keyboard support for desktop
  window.addEventListener('keydown', (e) => {
    if (solved) return;
    if (e.key >= '1' && e.key <= '9') {
      enterNumber(Number(e.key));
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      eraseSelected();
    } else if (selected.r >= 0) {
      if (e.key === 'ArrowUp') { selected.r = (selected.r + 8) % 9; renderBoard(); }
      if (e.key === 'ArrowDown') { selected.r = (selected.r + 1) % 9; renderBoard(); }
      if (e.key === 'ArrowLeft') { selected.c = (selected.c + 8) % 9; renderBoard(); }
      if (e.key === 'ArrowRight') { selected.c = (selected.c + 1) % 9; renderBoard(); }
    }
  });

  buildKeypad();
  await startNewPuzzle();
});
