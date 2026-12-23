/* ==========================================================================
   FRIENDSHIP QUEST — Secret Letter Reveal Logic
   Strictly enforces authentication + completed 4-level unlock check +
   safe text rendering (zero unsafe innerHTML).
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const loading = document.getElementById('letterLoading');
  const stage = document.getElementById('letterStage');
  const envelopeWrap = document.getElementById('envelopeWrap');
  const envelopeScene = document.getElementById('envelopeScene');
  const openBtn = document.getElementById('openLetterBtn');
  const parchmentWrap = document.getElementById('parchmentWrap');
  const rereadBtn = document.getElementById('rereadBtn');

  const auth = await window.FQAuth.requireAuth();
  if (!auth) return;

  const { profile } = auth;
  const progress = window.FQProgress.fetchProgress(null, profile.id);
  const completedCount = window.FQProgress.countCompleted(progress);

  if (!progress.secret_letter_unlocked || completedCount < 4) {
    window.location.replace('dashboard.html?locked=letter');
    return;
  }

  const letter = window.FQStore.getLetter(profile.id);

  document.getElementById('introHeading').textContent =
    `Congratulations, ${profile.full_name}! 🎉`;
  document.getElementById('envelopeRecipient').textContent =
    `For ${profile.full_name} 💌`;

  if (!letter) {
    document.getElementById('letterTitle').textContent =
      `${profile.full_name}'s Secret Letter`;
    document.getElementById('letterBody').textContent =
      'You unlocked your secret letter! Your friend is still finishing writing your special note — check back very soon. 💖';
    document.getElementById('memoriesSection').classList.add('hidden');
    document.getElementById('appreciationSection').classList.add('hidden');
    document.getElementById('letterClosing').textContent = 'With love always,';
    document.getElementById('letterSignature').textContent = 'Your Best Friend';
  } else {
    document.getElementById('letterTitle').textContent =
      letter.letter_title || `${profile.full_name}'s Secret Letter`;
    document.getElementById('letterRecipient').textContent =
      `Specially written for ${profile.full_name}`;
    document.getElementById('letterBody').textContent = letter.letter_content || '';

    const memSec = document.getElementById('memoriesSection');
    if (letter.letter_memories && letter.letter_memories.trim()) {
      document.getElementById('letterMemories').textContent = letter.letter_memories;
      memSec.classList.remove('hidden');
    } else {
      memSec.classList.add('hidden');
    }

    const appSec = document.getElementById('appreciationSection');
    if (letter.letter_appreciation && letter.letter_appreciation.trim()) {
      document.getElementById('letterAppreciation').textContent = letter.letter_appreciation;
      appSec.classList.remove('hidden');
    } else {
      appSec.classList.add('hidden');
    }

    const closingBlock = document.getElementById('letterClosingBlock');
    const closing = letter.letter_closing ||
      (letter.is_default ? '' : 'With all my love and gratitude,');
    const signature = letter.letter_signature ||
      (letter.is_default ? '' : 'Your Best Friend');

    document.getElementById('letterClosing').textContent = closing;
    document.getElementById('letterSignature').textContent = signature;
    closingBlock.classList.toggle('hidden', !closing && !signature);
  }

  let opening = false;

  function openEnvelope() {
    if (opening) return;
    opening = true;
    openBtn.disabled = true;
    window.FQSound?.envelope();
    envelopeScene.classList.add('is-opening');

    setTimeout(() => {
      window.FQUI.celebrate(36);
    }, 380);

    setTimeout(() => {
      envelopeWrap.classList.add('hidden');
      parchmentWrap.classList.remove('hidden');
      parchmentWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 950);
  }

  function closeToEnvelope() {
    opening = false;
    openBtn.disabled = false;
    envelopeScene.classList.remove('is-opening');
    parchmentWrap.classList.add('hidden');
    envelopeWrap.classList.remove('hidden');
    window.FQSound?.click();
  }

  openBtn.addEventListener('click', openEnvelope);
  envelopeScene.addEventListener('click', openEnvelope);
  rereadBtn.addEventListener('click', closeToEnvelope);

  loading.classList.add('hidden');
  stage.classList.remove('hidden');
});
