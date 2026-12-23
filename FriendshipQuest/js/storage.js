/* ==========================================================================
   FRIENDSHIP QUEST — Local-only account, progress, and letter storage
   All data is stored in this browser's localStorage.
   This is intentionally not secure account storage.
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'friendshipQuest.v1';

  const DEFAULT_ACCOUNTS = [
    { id: 'joanne', username: 'joanne', password: 'joanne123', fullName: 'Joanne', role: 'player', avatarEmoji: '🌷', avatarColor: '#ffe7f1', isActive: true },
    { id: 'april', username: 'april', password: 'april123', fullName: 'April', role: 'player', avatarEmoji: '🦋', avatarColor: '#e8f2ff', isActive: true },
    { id: 'raiane', username: 'raiane', password: 'raiane123', fullName: 'Raiane', role: 'player', avatarEmoji: '🌼', avatarColor: '#fff3d8', isActive: true },
    { id: 'xhannah', username: 'xhannah', password: 'xhannah123', fullName: 'Xhannah', role: 'player', avatarEmoji: '✨', avatarColor: '#eee5ff', isActive: true },
    { id: 'jehanne', username: 'jehanne', password: 'jehanne123', fullName: 'Jehanne', role: 'player', avatarEmoji: '🍓', avatarColor: '#ffe3df', isActive: true },
    { id: 'admin', username: 'admin', password: 'admin123', fullName: 'Administrator', role: 'admin', avatarEmoji: '👑', avatarColor: '#fff0bd', isActive: true }
  ];

  const DEFAULT_LETTERS = {
    jehanne: {
      letter_title: 'A Christmas & New Year Letter',
      letter_content:
        'Dear Jehanne,\n\nTo our youngest! I\'m grateful that we get to serve and grow together in the same church. I pray that God guides you and gives you wisdom, strength, and confidence as you take your CMUCAT exam. Always remember that God has a beautiful plan for you. Keep your faith strong, and never stop trusting Him. Enjoy your Christmas and New Year! God bless you always! ❤️'
    },
    xhannah: {
      letter_title: 'A Christmas & New Year Letter',
      letter_content:
        'Dear Xhannah,\n\nI\'m thankful that we get to serve God together in church. I admire your passion for everything you do, and of course, your humor that always brings laughter! Keep that passion and continue using your gifts for God\'s glory. As you continue your journey as an HE student, may God guide you in every step. Never stop growing in faith. Enjoy your Christmas and New Year! ❤️'
    },
    raiane: {
      letter_title: 'A Christmas & New Year Letter',
      letter_content:
        'Dear Raiane,\n\nI pray that God continues to guide you in your journey as a RadTech student. I know school isn\'t always easy, but I hope you never lose your faith and determination. May God give you strength, wisdom, and patience in every challenge you face. Keep going and trust His timing. Enjoy your Christmas and New Year! God bless you always! ❤️'
    },
    april: {
      letter_title: 'A Christmas & New Year Letter',
      letter_content:
        'Dear April,\n\nI\'m grateful that we get to share our church journey together. Thank you for bringing laughter and humor into our friendship. I pray that God continues to guide you in your journey as a Physical Education student. May He give you strength, wisdom, and opportunities to grow. Keep doing your best and always put God at the center of everything. Enjoy your Christmas and New Year! God bless! ❤️'
    },
    joanne: {
      letter_title: 'A Christmas & New Year Letter',
      letter_content:
        'Dear Joanne,\n\nHAHAHAHAHAHA!\n\n[Add a personalized letter here.]'
    }
  };

  function createDefaultLetter(account) {
    const template = DEFAULT_LETTERS[account.id];
    return {
      ...template,
      letter_memories: '',
      letter_appreciation: '',
      letter_closing: '',
      letter_signature: '',
      is_default: true,
      updated_at: new Date().toISOString()
    };
  }

  function ensureDefaultLetters(state) {
    let changed = false;

    Object.values(state.accounts).forEach((account) => {
      if (account.role !== 'player') return;

      const existing = state.letters[account.id];
      const isLegacyPlaceholder =
        existing &&
        existing.letter_content ===
          `Dear ${account.fullName}, this is your special Friendship Quest letter.`;

      if (!existing || isLegacyPlaceholder) {
        state.letters[account.id] = createDefaultLetter(account);
        changed = true;
      }
    });

    return changed;
  }

  function createInitialState() {
    const accounts = {};
    const progress = {};
    const letters = {};

    DEFAULT_ACCOUNTS.forEach((account) => {
      accounts[account.id] = { ...account };
      progress[account.id] = {
        level_1_completed: false,
        level_2_completed: false,
        level_3_completed: false,
        level_4_completed: false,
        secret_letter_unlocked: false,
        in_progress_levels: [],
        updated_at: new Date().toISOString()
      };
      if (account.role === 'player') {
        letters[account.id] = createDefaultLetter(account);
      }
    });

    return {
      version: 1,
      accounts,
      progress,
      letters,
      session: null
    };
  }

  function read() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createInitialState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(raw);
      if (!parsed.accounts || !parsed.progress || !parsed.letters) {
        throw new Error('Invalid local data');
      }
      if (ensureDefaultLetters(parsed)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      }
      return parsed;
    } catch (_) {
      const initial = createInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
  }

  function write(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function getProfile(id) {
    const state = read();
    const account = state.accounts[id];
    if (!account) return null;
    const { password, ...profile } = account;
    return profile;
  }

  function signIn(username, password) {
    const state = read();
    const normalized = String(username || '').trim().toLowerCase();
    const account = Object.values(state.accounts).find(
      (item) => item.username.toLowerCase() === normalized
    );
    if (!account || account.password !== password) {
      throw new Error('Incorrect username or password. Please check your login details and try again.');
    }
    if (!account.isActive) {
      throw new Error('This account has been deactivated. Please contact the administrator.');
    }
    state.session = account.id;
    write(state);
    const { password: _, ...profile } = account;
    return profile;
  }

  function getSession() {
    const state = read();
    return state.session ? getProfile(state.session) : null;
  }

  function signOut() {
    const state = read();
    state.session = null;
    write(state);
  }

  function getProgress(userId) {
    const state = read();
    return state.progress[userId] || {
      level_1_completed: false,
      level_2_completed: false,
      level_3_completed: false,
      level_4_completed: false,
      secret_letter_unlocked: false,
      in_progress_levels: []
    };
  }

  function saveProgress(userId, progress) {
    const state = read();
    state.progress[userId] = {
      ...progress,
      updated_at: new Date().toISOString()
    };
    write(state);
  }

  function completeLevel(userId, levelNumber) {
    const progress = getProgress(userId);
    progress[`level_${levelNumber}_completed`] = true;
    progress.in_progress_levels = (progress.in_progress_levels || []).filter(
      (level) => level !== levelNumber
    );
    if (levelNumber === 4) progress.secret_letter_unlocked = true;
    saveProgress(userId, progress);
    return progress;
  }

  function startSession(userId, levelNumber) {
    const progress = getProgress(userId);
    progress.in_progress_levels = Array.from(
      new Set([...(progress.in_progress_levels || []), levelNumber])
    );
    saveProgress(userId, progress);
    return { session_id: `${userId}-${levelNumber}`, level_number: levelNumber };
  }

  function recordFailed(userId, levelNumber) {
    const progress = getProgress(userId);
    progress.in_progress_levels = (progress.in_progress_levels || []).filter(
      (level) => level !== levelNumber
    );
    saveProgress(userId, progress);
  }

  function getLetter(userId) {
    return read().letters[userId] || null;
  }

  function saveLetter(userId, letter) {
    const state = read();
    state.letters[userId] = {
      ...letter,
      updated_at: new Date().toISOString()
    };
    write(state);
  }

  function getAdminOverview() {
    const state = read();
    const players = Object.values(state.accounts)
      .filter((account) => account.role === 'player')
      .map((account) => {
        const progress = state.progress[account.id];
        const letter = state.letters[account.id];
        const { password, ...profile } = account;
        return {
          ...profile,
          full_name: account.fullName,
          avatar_emoji: account.avatarEmoji,
          avatar_color: account.avatarColor,
          is_active: account.isActive,
          level_1_completed: progress.level_1_completed,
          level_2_completed: progress.level_2_completed,
          level_3_completed: progress.level_3_completed,
          level_4_completed: progress.level_4_completed,
          secret_letter_unlocked: progress.secret_letter_unlocked,
          has_letter: Boolean(letter),
          letter: letter
            ? {
                letter_title: letter.letter_title,
                letter_content: letter.letter_content,
                letter_memories: letter.letter_memories,
                letter_appreciation: letter.letter_appreciation,
                letter_closing: letter.letter_closing,
                letter_signature: letter.letter_signature
              }
            : null
        };
      });

    const stats = {
      total_players: players.length,
      active_players: players.filter((p) => p.is_active).length,
      total_completed_levels: players.reduce(
        (sum, p) =>
          sum +
          Number(p.level_1_completed) +
          Number(p.level_2_completed) +
          Number(p.level_3_completed) +
          Number(p.level_4_completed),
        0
      ),
      finished_all_four: players.filter(
        (p) =>
          p.level_1_completed &&
          p.level_2_completed &&
          p.level_3_completed &&
          p.level_4_completed
      ).length,
      letters_unlocked: players.filter((p) => p.secret_letter_unlocked).length
    };

    return { stats, players };
  }

  function setPlayerActive(userId, isActive) {
    const state = read();
    if (!state.accounts[userId]) throw new Error('Player not found.');
    state.accounts[userId].isActive = Boolean(isActive);
    write(state);
  }

  function resetProgress(userId) {
    const state = read();
    state.progress[userId] = {
      level_1_completed: false,
      level_2_completed: false,
      level_3_completed: false,
      level_4_completed: false,
      secret_letter_unlocked: false,
      in_progress_levels: [],
      updated_at: new Date().toISOString()
    };
    write(state);
  }

  window.FQStore = {
    signIn,
    getSession,
    signOut,
    getProfile,
    getProgress,
    saveProgress,
    completeLevel,
    startSession,
    recordFailed,
    getLetter,
    saveLetter,
    getAdminOverview,
    setPlayerActive,
    resetProgress
  };
})();
