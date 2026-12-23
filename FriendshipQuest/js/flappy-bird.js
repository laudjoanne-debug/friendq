/* ==========================================================================
   FRIENDSHIP QUEST — Level 3: Flappy Bird (Finite Finish-Line Canvas Game)
   Reach and pass all 10 pastel gates and soar through the golden FINISH arch!
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const access = await window.FQProgress.ensureLevelAccess(3);
  if (!access) return;

  const { client } = access;

  const canvas = document.getElementById('flappyCanvas');
  const ctx = canvas.getContext('2d');
  const startPrompt = document.getElementById('startPrompt');
  const scoreEl = document.getElementById('scoreVal');
  const gatesEl = document.getElementById('gatesVal');
  const routeFill = document.getElementById('routeFill');
  const flapBtn = document.getElementById('flapBtn');
  const restartBtn = document.getElementById('restartBtn');

  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const retryBtn = document.getElementById('retryBtn');
  const victoryOverlay = document.getElementById('victoryOverlay');
  const saveStatusEl = document.getElementById('saveStatus');
  const replayBtn = document.getElementById('replayBtn');

  const W = 460;
  const H = 560;
  const FLOOR_Y = H - 46;
  const TOTAL_GATES = 10;
  const PIPE_SPACING = 250;
  const START_OFFSET = 420;
  const FINISH_DISTANCE = START_OFFSET + TOTAL_GATES * PIPE_SPACING + 160;
  const PIPE_W = 58;
  const GAP_H = 172; // Friendly, fun gap size for mobile touch play

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  let sessionId = null;
  let state = 'ready'; // ready | running | gameover | victory
  let rafId = null;
  let lastTime = 0;

  let travel = 0;
  let gatesPassed = 0;
  let score = 0;
  let animTime = 0;
  let pipes = [];
  let sparkles = [];

  const bird = {
    x: 120,
    y: 250,
    r: 18,
    vy: 0
  };

  function buildCourse() {
    pipes = [];
    for (let i = 0; i < TOTAL_GATES; i++) {
      const worldX = START_OFFSET + i * PIPE_SPACING;
      const minTop = 92;
      const maxTop = FLOOR_Y - GAP_H - 96;
      const gapTop = minTop + Math.random() * (maxTop - minTop);
      pipes.push({
        worldX,
        gapTop,
        passed: false
      });
    }
  }

  async function initSession() {
    try {
      const s = await window.FQProgress.startSession(client, 3);
      sessionId = s.session_id;
    } catch (err) {
      window.FQUI.toast(err.message || 'Could not start game session.');
    }
  }

  function resetWorld() {
    travel = 0;
    gatesPassed = 0;
    score = 0;
    animTime = 0;
    bird.y = 250;
    bird.vy = 0;
    sparkles = [];
    scoreEl.textContent = '0';
    gatesEl.textContent = `0 / ${TOTAL_GATES}`;
    routeFill.style.width = '0%';
    buildCourse();
  }

  function flap() {
    if (state === 'ready') {
      startGame();
      return;
    }
    if (state !== 'running') return;
    bird.vy = -340;
    window.FQSound?.flap();
    sparkles.push({
      x: bird.x - 14,
      y: bird.y + 4,
      life: 0.45,
      size: 6 + Math.random() * 4
    });
  }

  async function startGame() {
    if (state === 'running') return;
    resetWorld();
    state = 'running';
    bird.vy = -210;
    startPrompt.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    victoryOverlay.classList.add('hidden');
    await initSession();
    lastTime = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function update(dt) {
    animTime += dt;
    const speed = 152 + Math.min(28, gatesPassed * 2.5);
    travel += speed * dt;

    // Gentle bird physics
    const gravity = 860;
    bird.vy += gravity * dt;
    bird.vy = Math.min(bird.vy, 440);
    bird.y += bird.vy * dt;

    // Ceiling soft clamp
    if (bird.y - bird.r < 0) {
      bird.y = bird.r;
      bird.vy = 0;
    }

    // Floor collision
    if (bird.y + bird.r >= FLOOR_Y) {
      bird.y = FLOOR_Y - bird.r;
      handleGameOver();
      return;
    }

    // Sparkle trail
    for (let i = sparkles.length - 1; i >= 0; i--) {
      sparkles[i].x -= speed * 0.7 * dt;
      sparkles[i].life -= dt;
      if (sparkles[i].life <= 0) sparkles.splice(i, 1);
    }

    // Pipe collisions & scoring
    const hitR = bird.r - 4;
    for (const p of pipes) {
      const screenX = bird.x + (p.worldX - travel);
      if (screenX + PIPE_W < -30 || screenX > W + 30) continue;

      if (!p.passed && screenX + PIPE_W < bird.x) {
        p.passed = true;
        gatesPassed += 1;
        score += 100;
        scoreEl.textContent = String(score);
        gatesEl.textContent = `${gatesPassed} / ${TOTAL_GATES}`;
        window.FQSound?.point();
      }

      if (bird.x + hitR > screenX && bird.x - hitR < screenX + PIPE_W) {
        const hitTop = bird.y - hitR < p.gapTop;
        const hitBottom = bird.y + hitR > p.gapTop + GAP_H;
        if (hitTop || hitBottom) {
          handleGameOver();
          return;
        }
      }
    }

    const pct = Math.min(100, Math.round((travel / FINISH_DISTANCE) * 100));
    routeFill.style.width = `${pct}%`;

    if (travel >= FINISH_DISTANCE) {
      handleVictory();
    }
  }

  function handleGameOver() {
    state = 'gameover';
    cancelAnimationFrame(rafId);
    window.FQSound?.hit();
    window.FQProgress.recordFailed(client, sessionId, score);
    document.getElementById('overScore').textContent =
      `You passed ${gatesPassed} / ${TOTAL_GATES} sky gates (Score: ${score}). Fly again!`;
    gameOverOverlay.classList.remove('hidden');
  }

  async function handleVictory() {
    state = 'victory';
    cancelAnimationFrame(rafId);
    window.FQSound?.victory();
    window.FQUI.celebrate(32);
    routeFill.style.width = '100%';
    draw();

    victoryOverlay.classList.remove('hidden');
    saveStatusEl.textContent = 'Saving your Level 3 progress... ✨';

    try {
      await window.FQProgress.completeLevel(client, {
        sessionId,
        levelNumber: 3,
        score,
        proof: { gates_passed: gatesPassed, total_gates: TOTAL_GATES }
      });
      saveStatusEl.textContent = '✅ Saved! Level 4 (Sudoku) is now unlocked!';
    } catch (err) {
      saveStatusEl.textContent = `⚠️ ${err.message || 'Could not save progress.'}`;
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCloud(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.arc(20, -6, 22, 0, Math.PI * 2);
    ctx.arc(42, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPipe(p) {
    const x = bird.x + (p.worldX - travel);
    if (x + PIPE_W < -20 || x > W + 20) return;

    // Top pillar
    const topGrad = ctx.createLinearGradient(x, 0, x + PIPE_W, 0);
    topGrad.addColorStop(0, '#c8b6ff');
    topGrad.addColorStop(0.5, '#e8d9ff');
    topGrad.addColorStop(1, '#b69cff');
    ctx.fillStyle = topGrad;
    roundRect(x, -10, PIPE_W, p.gapTop + 10, 12);
    ctx.fill();

    // Top cap
    ctx.fillStyle = '#ff9ec4';
    roundRect(x - 5, p.gapTop - 22, PIPE_W + 10, 22, 10);
    ctx.fill();

    // Bottom pillar
    const botY = p.gapTop + GAP_H;
    const botH = FLOOR_Y - botY;
    ctx.fillStyle = topGrad;
    roundRect(x, botY, PIPE_W, botH + 10, 12);
    ctx.fill();

    // Bottom cap
    ctx.fillStyle = '#ff9ec4';
    roundRect(x - 5, botY, PIPE_W + 10, 22, 10);
    ctx.fill();
  }

  function drawFinishArch() {
    const x = bird.x + (FINISH_DISTANCE - travel);
    if (x < -80 || x > W + 100) return;

    // Golden rainbow arch line
    ctx.save();
    ctx.fillStyle = 'rgba(255, 224, 125, 0.36)';
    ctx.fillRect(x - 8, 0, 28, FLOOR_Y);

    ctx.strokeStyle = '#ff7eb3';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(x + 6, 0);
    ctx.lineTo(x + 6, FLOOR_Y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#ff7fb2';
    roundRect(x - 36, 68, 86, 36, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px Fredoka, Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH!', x + 7, 86);
    ctx.restore();
  }

  function drawBird() {
    ctx.save();
    ctx.translate(bird.x, bird.y);
    const tilt = Math.max(-0.45, Math.min(0.65, bird.vy / 580));
    ctx.rotate(tilt);

    // Body
    ctx.fillStyle = '#ff9ec4';
    ctx.beginPath();
    ctx.ellipse(0, 0, 21, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Belly highlight
    ctx.fillStyle = '#fff0f6';
    ctx.beginPath();
    ctx.ellipse(3, 5, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flapping wing
    const wingY = Math.sin(animTime * 18) * 5;
    ctx.fillStyle = '#c9b6ff';
    ctx.beginPath();
    ctx.ellipse(-6, wingY, 10, 6.5, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Tail feather
    ctx.fillStyle = '#b492ff';
    ctx.beginPath();
    ctx.moveTo(-18, -2);
    ctx.lineTo(-28, -9);
    ctx.lineTo(-26, 5);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = '#3f2d56';
    ctx.beginPath();
    ctx.arc(10, -5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(11.3, -6.3, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = '#ffc95c';
    ctx.beginPath();
    ctx.moveTo(19, -2);
    ctx.lineTo(30, 1);
    ctx.lineTo(19, 6);
    ctx.closePath();
    ctx.fill();

    // Blush
    ctx.fillStyle = 'rgba(255, 110, 165, 0.65)';
    ctx.beginPath();
    ctx.ellipse(7, 3, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function draw() {
    // Dreamy sky
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    sky.addColorStop(0, '#dfd0ff');
    sky.addColorStop(0.55, '#ffe6f2');
    sky.addColorStop(1, '#dcf0ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, FLOOR_Y);

    // Subtle stars
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 6; i++) {
      const sx = ((i * 95 + 30) - travel * 0.08) % (W + 40);
      const x = sx < -20 ? sx + W + 40 : sx;
      ctx.beginPath();
      ctx.arc(x, 45 + (i % 3) * 42, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Parallax clouds
    drawCloud(((80 - travel * 0.14) % (W + 120) + (W + 120)) % (W + 120) - 60, 110, 1.0);
    drawCloud(((300 - travel * 0.1) % (W + 120) + (W + 120)) % (W + 120) - 60, 72, 1.15);
    drawCloud(((420 - travel * 0.18) % (W + 120) + (W + 120)) % (W + 120) - 60, 160, 0.85);

    // Start marker near beginning
    const startX = bird.x - travel + 20;
    if (startX > -60) {
      ctx.fillStyle = 'rgba(163, 123, 245, 0.65)';
      roundRect(startX, 110, 68, 28, 10);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 13px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('START', startX + 34, 124);
    }

    pipes.forEach(drawPipe);
    drawFinishArch();

    // Sparkles behind bird
    sparkles.forEach((s) => {
      ctx.fillStyle = `rgba(255, 240, 160, ${Math.max(0, s.life * 2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
      ctx.fill();
    });

    // Ground strip
    ctx.fillStyle = '#d3f2de';
    ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
    ctx.fillStyle = '#97d6b0';
    ctx.fillRect(0, FLOOR_Y, W, 6);

    drawBird();
  }

  function loop(now) {
    if (state !== 'running') return;
    const dt = Math.min(0.045, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    if (state === 'running') {
      rafId = requestAnimationFrame(loop);
    }
  }

  // Controls
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    flap();
  });
  startPrompt.addEventListener('click', () => flap());
  flapBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    flap();
  });
  restartBtn.addEventListener('click', () => {
    window.FQSound?.click();
    startGame();
  });
  retryBtn.addEventListener('click', () => {
    window.FQSound?.click();
    startGame();
  });
  replayBtn.addEventListener('click', () => {
    window.FQSound?.click();
    startGame();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      flap();
    }
  });

  resetWorld();
  draw();
});
