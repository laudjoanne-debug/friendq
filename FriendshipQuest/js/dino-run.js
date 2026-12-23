/* ==========================================================================
   FRIENDSHIP QUEST — Level 2: Dino Run (Finite Finish-Line Canvas Game)
   Controls: Tap canvas / Jump button on mobile, SPACE / UP ARROW on desktop.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const access = await window.FQProgress.ensureLevelAccess(2);
  if (!access) return;

  const { client } = access;

  const canvas = document.getElementById('dinoCanvas');
  const ctx = canvas.getContext('2d');
  const promptOverlay = document.getElementById('startPrompt');
  const scoreEl = document.getElementById('scoreVal');
  const distEl = document.getElementById('distVal');
  const routeFill = document.getElementById('routeFill');
  const jumpBtn = document.getElementById('jumpBtn');
  const restartBtn = document.getElementById('restartBtn');

  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const retryBtn = document.getElementById('retryBtn');
  const victoryOverlay = document.getElementById('victoryOverlay');
  const saveStatusEl = document.getElementById('saveStatus');
  const replayBtn = document.getElementById('replayBtn');

  // Logical game world dimensions (auto-scaled crisply for HiDPI mobile/desktop)
  const W = 720;
  const H = 360;
  const GROUND_Y = 296;
  const FINISH_DISTANCE = 5400; // Finite finish line (~22-26s run)

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  let sessionId = null;
  let state = 'ready'; // ready | running | gameover | victory
  let rafId = null;
  let lastTime = 0;

  let distance = 0;
  let score = 0;
  let speed = 250;
  let animTime = 0;
  let spawnTimer = 0;
  let obstacles = [];
  let clouds = [];
  let petals = [];

  const dino = {
    x: 112,
    y: GROUND_Y,
    w: 44,
    h: 50,
    vy: 0,
    grounded: true
  };

  function seedScenery() {
    clouds = [
      { x: 90, y: 66, s: 1.0, v: 26 },
      { x: 310, y: 50, s: 1.2, v: 18 },
      { x: 560, y: 84, s: 0.9, v: 22 }
    ];
    petals = Array.from({ length: 10 }, (_, i) => ({
      x: i * 80 + Math.random() * 40,
      y: GROUND_Y + 12 + Math.random() * 28,
      c: ['#ff9ec4', '#c9b6ff', '#ffd966', '#ffffff'][i % 4]
    }));
  }

  async function initSession() {
    try {
      const s = await window.FQProgress.startSession(client, 2);
      sessionId = s.session_id;
    } catch (err) {
      window.FQUI.toast(err.message || 'Could not start game session.');
    }
  }

  function resetWorld() {
    distance = 0;
    score = 0;
    speed = 245;
    animTime = 0;
    spawnTimer = 1.25;
    obstacles = [];
    dino.y = GROUND_Y;
    dino.vy = 0;
    dino.grounded = true;
    scoreEl.textContent = '0';
    distEl.textContent = '0%';
    routeFill.style.width = '0%';
    seedScenery();
  }

  function jump() {
    if (state === 'ready') {
      startGame();
      return;
    }
    if (state !== 'running') return;
    if (dino.grounded) {
      dino.vy = -575;
      dino.grounded = false;
      window.FQSound?.jump();
    }
  }

  async function startGame() {
    if (state === 'running') return;
    resetWorld();
    state = 'running';
    promptOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    victoryOverlay.classList.add('hidden');
    await initSession();
    lastTime = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function spawnObstacle() {
    // Stop spawning right before the finish line so ending is celebratory & fair
    if (FINISH_DISTANCE - distance < 420) return;

    const kind = Math.random() < 0.55 ? 'cactus' : 'gift';
    const h = kind === 'cactus' ? 38 + Math.random() * 14 : 34;
    const w = kind === 'cactus' ? 26 : 34;
    obstacles.push({
      x: W + 30,
      y: GROUND_Y,
      w,
      h,
      kind,
      passed: false
    });
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function update(dt) {
    animTime += dt;
    // Smooth progressive speed ramp
    const pct = Math.min(1, distance / FINISH_DISTANCE);
    speed = 245 + pct * 95;
    distance += speed * dt;
    score = Math.floor(distance / 18);

    scoreEl.textContent = String(score);
    const pctDisplay = Math.min(100, Math.round((distance / FINISH_DISTANCE) * 100));
    distEl.textContent = `${pctDisplay}%`;
    routeFill.style.width = `${pctDisplay}%`;

    // Dino physics
    const gravity = 1520;
    dino.vy += gravity * dt;
    dino.y += dino.vy * dt;
    if (dino.y >= GROUND_Y) {
      dino.y = GROUND_Y;
      dino.vy = 0;
      dino.grounded = true;
    }

    // Parallax clouds & ground flowers
    clouds.forEach((c) => {
      c.x -= c.v * dt;
      if (c.x < -80) c.x = W + 60;
    });
    petals.forEach((p) => {
      p.x -= speed * dt;
      if (p.x < -12) p.x = W + 12;
    });

    // Spawn & move obstacles
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle();
      const baseInterval = Math.max(1.08, 1.72 - pct * 0.45);
      spawnTimer = baseInterval + Math.random() * 0.55;
    }

    const dinoHitbox = {
      x: dino.x + 10,
      y: dino.y - dino.h + 10,
      w: dino.w - 18,
      h: dino.h - 12
    };

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.x -= speed * dt;

      if (!o.passed && o.x + o.w < dino.x) {
        o.passed = true;
        score += 10;
        window.FQSound?.point();
      }

      const obsHitbox = {
        x: o.x + 4,
        y: o.y - o.h + 6,
        w: o.w - 8,
        h: o.h - 6
      };

      if (rectsOverlap(dinoHitbox, obsHitbox)) {
        handleGameOver();
        return;
      }

      if (o.x + o.w < -40) obstacles.splice(i, 1);
    }

    if (distance >= FINISH_DISTANCE) {
      handleVictory();
    }
  }

  function handleGameOver() {
    state = 'gameover';
    cancelAnimationFrame(rafId);
    window.FQSound?.hit();
    window.FQProgress.recordFailed(client, sessionId, score);
    document.getElementById('overScore').textContent =
      `You reached ${Math.min(99, Math.round((distance / FINISH_DISTANCE) * 100))}% of the trail (Score: ${score}). Try again!`;
    gameOverOverlay.classList.remove('hidden');
  }

  async function handleVictory() {
    state = 'victory';
    cancelAnimationFrame(rafId);
    window.FQSound?.victory();
    window.FQUI.celebrate(32);

    distEl.textContent = '100%';
    routeFill.style.width = '100%';
    draw();

    victoryOverlay.classList.remove('hidden');
    saveStatusEl.textContent = 'Saving your Level 2 progress... ✨';

    try {
      await window.FQProgress.completeLevel(client, {
        sessionId,
        levelNumber: 2,
        score,
        proof: { distance: 100, raw_distance: Math.round(distance) }
      });
      saveStatusEl.textContent = '✅ Saved! Level 3 (Flappy Bird) is now unlocked!';
    } catch (err) {
      saveStatusEl.textContent = `⚠️ ${err.message || 'Could not save progress.'}`;
    }
  }

  function drawCloud(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.arc(20, -6, 22, 0, Math.PI * 2);
    ctx.arc(42, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBanner(x, label, color) {
    if (x < -80 || x > W + 80) return;
    ctx.save();
    // Pole
    ctx.fillStyle = '#7c5ba8';
    ctx.fillRect(x, GROUND_Y - 122, 7, 122);
    ctx.fillRect(x + 62, GROUND_Y - 122, 7, 122);
    // Ribbon
    ctx.fillStyle = color;
    roundRect(x - 10, GROUND_Y - 122, 89, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px Fredoka, Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 34.5, GROUND_Y - 106);
    ctx.restore();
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

  function drawDino() {
    ctx.save();
    const x = dino.x;
    const y = dino.y;
    const legSwing = dino.grounded && state === 'running' ? Math.sin(animTime * 18) * 6 : 0;

    // Shadow on ground
    const heightOff = Math.max(0, GROUND_Y - y);
    const shadowScale = Math.max(0.4, 1 - heightOff / 180);
    ctx.fillStyle = 'rgba(114, 78, 199, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x + 22, GROUND_Y + 4, 22 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail
    ctx.fillStyle = '#9e77f5';
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 22);
    ctx.lineTo(x - 12, y - 30 + (dino.grounded ? Math.sin(animTime * 12) * 3 : -4));
    ctx.lineTo(x + 8, y - 10);
    ctx.closePath();
    ctx.fill();

    // Legs
    ctx.fillStyle = '#8b62e8';
    roundRect(x + 11, y - 14 + legSwing * 0.5, 9, 14, 4);
    ctx.fill();
    roundRect(x + 26, y - 14 - legSwing * 0.5, 9, 14, 4);
    ctx.fill();

    // Body
    ctx.fillStyle = '#b492ff';
    roundRect(x + 6, y - 36, 30, 26, 12);
    ctx.fill();

    // Pastel belly
    ctx.fillStyle = '#f2eaff';
    roundRect(x + 16, y - 30, 16, 17, 8);
    ctx.fill();

    // Head
    ctx.fillStyle = '#c5a8ff';
    roundRect(x + 18, y - 54, 28, 24, 10);
    ctx.fill();

    // Cute bow on top!
    ctx.fillStyle = '#ff8cb8';
    ctx.beginPath();
    ctx.ellipse(x + 24, y - 56, 6, 4, -0.35, 0, Math.PI * 2);
    ctx.ellipse(x + 32, y - 56, 6, 4, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(x + 28, y - 56, 3, 0, Math.PI * 2);
    ctx.fill();

    // Eye & blush
    ctx.fillStyle = '#3f2d56';
    ctx.beginPath();
    ctx.arc(x + 37, y - 44, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 38, y - 45, 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 130, 180, 0.72)';
    ctx.beginPath();
    ctx.ellipse(x + 33, y - 38, 4.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny smile
    ctx.strokeStyle = '#3f2d56';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x + 41, y - 39, 3.2, 0.2, Math.PI - 0.5);
    ctx.stroke();

    ctx.restore();
  }

  function drawObstacle(o) {
    ctx.save();
    if (o.kind === 'cactus') {
      // Cute pastel cactus with a tiny pink blossom
      ctx.fillStyle = '#7ad4aa';
      roundRect(o.x + 6, o.y - o.h, o.w - 12, o.h, 7);
      ctx.fill();
      roundRect(o.x, o.y - o.h * 0.65, 9, 14, 4);
      ctx.fill();
      roundRect(o.x + o.w - 9, o.y - o.h * 0.55, 9, 12, 4);
      ctx.fill();
      // Blossom
      ctx.fillStyle = '#ff9ec4';
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y - o.h - 2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe580';
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y - o.h - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Pastel gift box obstacle
      ctx.fillStyle = '#ffb7d5';
      roundRect(o.x, o.y - o.h, o.w, o.h, 6);
      ctx.fill();
      ctx.fillStyle = '#fff5c2';
      ctx.fillRect(o.x + o.w / 2 - 3, o.y - o.h, 6, o.h);
      ctx.fillRect(o.x, o.y - o.h / 2 - 3, o.w, 6);
    }
    ctx.restore();
  }

  function draw() {
    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#d8efff');
    sky.addColorStop(0.65, '#f6ecff');
    sky.addColorStop(1, '#fff3eb');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, GROUND_Y);

    // Sun glow
    ctx.fillStyle = 'rgba(255, 232, 160, 0.8)';
    ctx.beginPath();
    ctx.arc(620, 74, 34, 0, Math.PI * 2);
    ctx.fill();

    // Clouds
    clouds.forEach((c) => drawCloud(c.x, c.y, c.s));

    // Distant soft hills
    ctx.fillStyle = 'rgba(208, 224, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= W + 60; x += 40) {
      ctx.lineTo(x, GROUND_Y - 28 - Math.sin((x + distance * 0.12) * 0.012) * 18);
    }
    ctx.lineTo(W, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Start & Finish banners in world space
    const startX = dino.x + 30 - distance;
    const finishX = dino.x + 30 + (FINISH_DISTANCE - distance);
    drawBanner(startX, 'START', '#a37bf5');
    drawBanner(finishX, 'FINISH', '#ff7fb2');

    // Ground strip
    ctx.fillStyle = '#d3f2de';
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = '#97d6b0';
    ctx.fillRect(0, GROUND_Y, W, 6);

    // Ground petals
    petals.forEach((p) => {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Obstacles & Dino
    obstacles.forEach(drawObstacle);
    drawDino();
  }

  function loop(now) {
    if (state !== 'running') return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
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
    jump();
  });
  promptOverlay.addEventListener('click', () => jump());
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    jump();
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
      jump();
    }
  });

  resetWorld();
  draw();
});
