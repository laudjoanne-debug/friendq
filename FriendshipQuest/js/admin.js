/* ==========================================================================
   FRIENDSHIP QUEST — Local administrator dashboard
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const loading = document.getElementById('adminLoading');
  const content = document.getElementById('adminContent');
  const alertBox = document.getElementById('adminAlert');
  const auth = await window.FQAuth.requireAuth({ requireAdmin: true });
  if (!auth) return;

  document.getElementById('adminGreeting').textContent =
    `Welcome, ${auth.profile.full_name} 👑`;

  const playerSelect = document.getElementById('letterPlayerSelect');
  const titleInput = document.getElementById('letterTitleInput');
  const bodyInput = document.getElementById('letterBodyInput');
  const memoriesInput = document.getElementById('letterMemoriesInput');
  const appreciationInput = document.getElementById('letterAppreciationInput');
  const closingInput = document.getElementById('letterClosingInput');
  const signatureInput = document.getElementById('letterSignatureInput');
  const saveLetterBtn = document.getElementById('saveLetterBtn');
  const letterForm = document.getElementById('letterForm');
  let players = [];

  function showAlert(message, type = 'success') {
    alertBox.textContent = message;
    alertBox.className = `fq-alert fq-alert-${type} show`;
  }

  function updatePreview() {
    document.getElementById('prevTitle').textContent =
      titleInput.value.trim() || 'A Secret Letter For You';
    document.getElementById('prevBody').textContent = bodyInput.value;
    document.getElementById('prevMemories').textContent = memoriesInput.value;
    document.getElementById('prevAppreciation').textContent = appreciationInput.value;
    document.getElementById('prevClosing').textContent =
      closingInput.value.trim() || 'With all my love and gratitude,';
    document.getElementById('prevSignature').textContent =
      signatureInput.value.trim() || 'Your Best Friend';
  }

  function loadSelectedPlayerLetter() {
    const player = players.find((item) => item.id === playerSelect.value);
    if (!player) return;
    const letter = player.letter;
    titleInput.value = letter?.letter_title || `For ${player.full_name}, My Dear Friend 💌`;
    bodyInput.value = letter?.letter_content || '';
    memoriesInput.value = letter?.letter_memories || '';
    appreciationInput.value = letter?.letter_appreciation || '';
    closingInput.value = letter?.letter_closing || 'With all my love and gratitude,';
    signatureInput.value = letter?.letter_signature || 'Your Best Friend';
    updatePreview();
  }

  function renderPlayers() {
    const list = document.getElementById('playersList');
    list.innerHTML = '';
    playerSelect.innerHTML = '';

    players.forEach((player) => {
      const option = document.createElement('option');
      option.value = player.id;
      option.textContent = `${player.full_name} (@${player.username})`;
      playerSelect.appendChild(option);

      const row = document.createElement('div');
      row.className = 'player-row';
      const identity = document.createElement('div');
      identity.className = 'player-identity';
      const avatar = document.createElement('div');
      avatar.className = 'player-mini-avatar';
      avatar.textContent = player.avatar_emoji;
      avatar.style.background = player.avatar_color;
      const info = document.createElement('div');
      const name = document.createElement('p');
      name.className = 'player-name';
      name.textContent = player.full_name;
      const meta = document.createElement('div');
      meta.className = 'player-meta';
      meta.textContent = `@${player.username} · ${player.is_active ? 'Active' : 'Inactive'}`;
      info.append(name, meta);
      identity.append(avatar, info);

      const chips = document.createElement('div');
      chips.className = 'level-chips';
      [
        ['L1', player.level_1_completed],
        ['L2', player.level_2_completed],
        ['L3', player.level_3_completed],
        ['L4', player.level_4_completed],
        ['💌', player.secret_letter_unlocked]
      ].forEach(([label, done]) => {
        const chip = document.createElement('span');
        chip.className = `lvl-chip ${done ? 'done' : ''}`;
        chip.textContent = `${done ? '✓ ' : ''}${label}`;
        chips.appendChild(chip);
      });

      const actions = document.createElement('div');
      actions.className = 'player-actions';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'fq-btn fq-btn-soft fq-btn-sm';
      edit.textContent = 'Edit Letter 💌';
      edit.addEventListener('click', () => {
        playerSelect.value = player.id;
        loadSelectedPlayerLetter();
        document.getElementById('letterEditorPanel').scrollIntoView({ behavior: 'smooth' });
      });

      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'fq-btn fq-btn-secondary fq-btn-sm';
      toggle.textContent = player.is_active ? 'Deactivate' : 'Activate';
      toggle.addEventListener('click', () => {
        window.FQStore.setPlayerActive(player.id, !player.is_active);
        loadOverview();
      });

      const reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'fq-btn fq-btn-danger fq-btn-sm';
      reset.textContent = 'Reset Progress';
      reset.addEventListener('click', () => {
        if (!window.confirm(`Reset all progress for ${player.full_name}?`)) return;
        window.FQStore.resetProgress(player.id);
        loadOverview();
      });

      actions.append(edit, toggle, reset);
      row.append(identity, chips, actions);
      list.appendChild(row);
    });
  }

  function loadOverview() {
    const overview = window.FQStore.getAdminOverview();
    players = overview.players;
    document.getElementById('statTotal').textContent = overview.stats.total_players;
    document.getElementById('statActive').textContent = overview.stats.active_players;
    document.getElementById('statLevels').textContent = overview.stats.total_completed_levels;
    document.getElementById('statFinished').textContent = overview.stats.finished_all_four;
    document.getElementById('statLetters').textContent = overview.stats.letters_unlocked;
    renderPlayers();
    loadSelectedPlayerLetter();
  }

  [titleInput, bodyInput, memoriesInput, appreciationInput, closingInput, signatureInput]
    .forEach((input) => input.addEventListener('input', updatePreview));
  playerSelect.addEventListener('change', loadSelectedPlayerLetter);

  letterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const userId = playerSelect.value;
    if (!userId) return;
    window.FQStore.saveLetter(userId, {
      letter_title: titleInput.value.trim(),
      letter_content: bodyInput.value,
      letter_memories: memoriesInput.value,
      letter_appreciation: appreciationInput.value,
      letter_closing: closingInput.value.trim(),
      letter_signature: signatureInput.value.trim()
    });
    window.FQSound?.match();
    showAlert('Secret letter saved locally! 💌');
    loadOverview();
  });

  loadOverview();
  loading.classList.add('hidden');
  content.classList.remove('hidden');
});
