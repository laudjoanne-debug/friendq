/* ==========================================================================
   FRIENDSHIP QUEST — Main Dashboard Logic
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const loading = document.getElementById('dashLoading');
  const content = document.getElementById('dashContent');
  const alertBox = document.getElementById('dashAlert');

  const auth = await window.FQAuth.requireAuth();
  if (!auth) return;

  const { client, profile } = auth;
  const progress = await window.FQProgress.fetchProgress(client, profile.id);

  // Show admin shortcut only for verified admin role
  if (profile.role === 'admin') {
    document.getElementById('adminNavBtn')?.classList.remove('hidden');
  }

  // Handle locked redirect notice
  const params = new URLSearchParams(window.location.search);
  const lockedLvl = params.get('locked');
  if (lockedLvl === 'letter') {
    alertBox.textContent = 'Complete all four mini-games first to unlock your secret letter! 💌';
    alertBox.className = 'fq-alert fq-alert-info show';
  } else if (lockedLvl) {
    alertBox.textContent = `Level ${lockedLvl} is still locked! Complete the previous challenge first. 🔒`;
    alertBox.className = 'fq-alert fq-alert-info show';
  }

  // Populate greeting
  const avatarEl = document.getElementById('playerAvatar');
  avatarEl.textContent = profile.avatar_emoji || '🌸';
  avatarEl.style.background = profile.avatar_color || '#f2ecff';
  document.getElementById('playerGreeting').textContent = `Welcome to Friendship Quest, ${profile.full_name}!`;
  document.getElementById('playerChipName').textContent = profile.full_name;

  // Overall progress
  const completedCount = window.FQProgress.countCompleted(progress);
  const pct = Math.round((completedCount / 4) * 100);
  document.getElementById('overallLabel').textContent = `${completedCount} / 4 Challenges Completed`;
  document.getElementById('overallPercent').textContent = `${pct}%`;
  requestAnimationFrame(() => {
    document.getElementById('overallFill').style.width = `${pct}%`;
  });

  // Render 4 level cards
  const grid = document.getElementById('levelsGrid');
  grid.innerHTML = '';

  const badgeMeta = {
    COMPLETED: { cls: 'fq-badge-completed', icon: '✅', label: 'Completed' },
    'IN PROGRESS': { cls: 'fq-badge-progress', icon: '✨', label: 'In Progress' },
    AVAILABLE: { cls: 'fq-badge-available', icon: '🎀', label: 'Available' },
    LOCKED: { cls: 'fq-badge-locked', icon: '🔒', label: 'Locked' }
  };

  window.FQProgress.LEVELS.forEach((lvl, idx) => {
    const status = window.FQProgress.getLevelStatus(progress, lvl.number);
    const meta = badgeMeta[status];
    const isLocked = status === 'LOCKED';

    const card = document.createElement('article');
    card.className = `level-card ${isLocked ? 'is-locked' : ''}`;
    card.style.animationDelay = `${idx * 70}ms`;

    const top = document.createElement('div');
    top.className = 'level-card-top';

    const img = document.createElement('img');
    img.src = lvl.image;
    img.alt = `${lvl.title} illustration`;
    img.className = 'level-illus';
    img.style.background = lvl.accent;

    const badge = document.createElement('span');
    badge.className = `fq-badge ${meta.cls}`;
    badge.textContent = `${meta.icon} ${meta.label}`;

    top.append(img, badge);

    const num = document.createElement('p');
    num.className = 'level-number';
    num.textContent = `Level ${lvl.number}`;

    const title = document.createElement('h3');
    title.className = 'level-title';
    title.textContent = lvl.title;

    const sub = document.createElement('p');
    sub.className = 'level-sub';
    sub.textContent = lvl.subtitle;

    const desc = document.createElement('p');
    desc.className = 'level-desc';
    desc.textContent = lvl.description;

    const actions = document.createElement('div');
    actions.className = 'level-card-actions';

    if (isLocked) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fq-btn fq-btn-secondary';
      btn.disabled = true;
      btn.textContent = `🔒 Finish Level ${lvl.number - 1} First`;
      actions.appendChild(btn);
    } else {
      const link = document.createElement('a');
      link.href = lvl.href;
      link.className = status === 'COMPLETED' ? 'fq-btn fq-btn-secondary' : 'fq-btn fq-btn-primary';
      link.textContent =
        status === 'COMPLETED'
          ? 'Play Again 💞'
          : status === 'IN PROGRESS'
          ? 'Continue Quest ✨'
          : 'Play Now 💖';
      link.addEventListener('click', () => window.FQSound?.click());
      actions.appendChild(link);
    }

    card.append(top, num, title, sub, desc, actions);
    grid.appendChild(card);
  });

  // Secret Letter Status Card
  const letterBanner = document.getElementById('letterBanner');
  const letterBadge = document.getElementById('letterBadge');
  const letterTitle = document.getElementById('letterTitle');
  const letterDesc = document.getElementById('letterDesc');
  const letterCta = document.getElementById('letterCta');

  const letterUnlocked =
    Boolean(progress.secret_letter_unlocked) && completedCount === 4;

  if (letterUnlocked) {
    letterBanner.classList.add('unlocked');
    letterBadge.className = 'fq-badge fq-badge-completed';
    letterBadge.textContent = '💌 Unlocked';
    letterTitle.textContent = `${profile.full_name}'s Secret Letter Is Ready!`;
    letterDesc.textContent = 'You completed every challenge. Tap below to open your personalized envelope!';
    letterCta.innerHTML = '';
    const openLink = document.createElement('a');
    openLink.href = 'secret-letter.html';
    openLink.className = 'fq-btn fq-btn-primary';
    openLink.textContent = 'Open My Secret Letter 💌';
    openLink.addEventListener('click', () => window.FQSound?.click());
    letterCta.appendChild(openLink);
  } else {
    letterBadge.className = 'fq-badge fq-badge-locked';
    letterBadge.textContent = '🔒 Locked';
    letterTitle.textContent = `${profile.full_name}'s Secret Letter`;
    const remaining = 4 - completedCount;
    letterDesc.textContent = `Complete ${remaining} more challenge${remaining === 1 ? '' : 's'} to break the wax seal and read your surprise!`;
    letterCta.innerHTML = '';
    const lockedBtn = document.createElement('button');
    lockedBtn.type = 'button';
    lockedBtn.className = 'fq-btn fq-btn-secondary';
    lockedBtn.disabled = true;
    lockedBtn.textContent = '🔒 Sealed Until Complete';
    letterCta.appendChild(lockedBtn);
  }

  loading.classList.add('hidden');
  content.classList.remove('hidden');
});
