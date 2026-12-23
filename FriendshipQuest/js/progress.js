/* ==========================================================================
   FRIENDSHIP QUEST — Local progress manager
   ========================================================================== */

(function () {
  const LEVELS = [
    { number: 1, key: 'level_1_completed', title: 'Memory Match', subtitle: 'Remember Our Memories', description: 'Flip the pastel keepsake cards and match every pair to unlock Level 2.', href: 'memory-match.html', image: 'assets/cards/level-memory.svg', accent: '#ffeaf3' },
    { number: 2, key: 'level_2_completed', title: 'Dino Run', subtitle: 'Keep Moving Forward!', description: 'Dash and jump past pastel obstacles until you cross the finish line!', href: 'dino-run.html', image: 'assets/cards/level-dino.svg', accent: '#e5f4ff' },
    { number: 3, key: 'level_3_completed', title: 'Flappy Bird', subtitle: 'Fly Towards the Memories!', description: 'Soar through the dreamy clouds and reach the golden finish arch.', href: 'flappy-bird.html', image: 'assets/cards/level-flappy.svg', accent: '#f3eaff' },
    { number: 4, key: 'level_4_completed', title: 'Sudoku', subtitle: 'The Final Challenge', description: 'Complete the 9×9 pastel puzzle to unlock your personal secret letter!', href: 'sudoku.html', image: 'assets/cards/level-sudoku.svg', accent: '#fff2e5' }
  ];

  function fetchProgress(_client, userId) {
    const progress = window.FQStore.getProgress(userId);
    return {
      ...progress,
      in_progress_levels: new Set(progress.in_progress_levels || [])
    };
  }

  function isLevelUnlocked(progress, levelNumber) {
    if (levelNumber === 1) return true;
    return Boolean(progress[`level_${levelNumber - 1}_completed`]);
  }

  function getLevelStatus(progress, levelNumber) {
    if (progress[`level_${levelNumber}_completed`]) return 'COMPLETED';
    if (!isLevelUnlocked(progress, levelNumber)) return 'LOCKED';
    if (progress.in_progress_levels?.has(levelNumber)) return 'IN PROGRESS';
    return 'AVAILABLE';
  }

  function countCompleted(progress) {
    return [1, 2, 3, 4].filter((level) =>
      Boolean(progress[`level_${level}_completed`])
    ).length;
  }

  function startSession(_client, levelNumber) {
    const profile = window.FQStore.getSession();
    return window.FQStore.startSession(profile.id, levelNumber);
  }

  function completeLevel(_client, { levelNumber, score = 0 }) {
    const profile = window.FQStore.getSession();
    window.FQStore.completeLevel(profile.id, levelNumber);
    return { level_number: levelNumber, score };
  }

  function recordFailed(_client, _sessionId, _score) {
    const profile = window.FQStore.getSession();
    const level = Number(String(_sessionId).split('-').pop());
    if (profile && level) window.FQStore.recordFailed(profile.id, level);
  }

  async function ensureLevelAccess(levelNumber) {
    const auth = await window.FQAuth.requireAuth();
    if (!auth) return null;
    const progress = fetchProgress(null, auth.profile.id);
    if (!isLevelUnlocked(progress, levelNumber)) {
      window.location.replace(`dashboard.html?locked=${levelNumber}`);
      return null;
    }
    return { ...auth, progress };
  }

  window.FQProgress = {
    LEVELS,
    fetchProgress,
    isLevelUnlocked,
    getLevelStatus,
    countCompleted,
    startSession,
    completeLevel,
    recordFailed,
    ensureLevelAccess
  };
})();
