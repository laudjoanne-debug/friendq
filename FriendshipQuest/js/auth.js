/* ==========================================================================
   FRIENDSHIP QUEST — Local authentication and protected route guards
   ========================================================================== */

(function () {
  function signIn(username, password) {
    if (!username) throw new Error('Please enter your username.');
    if (!password) throw new Error('Please enter your password.');
    const profile = window.FQStore.signIn(username, password);
    return { ...profile, full_name: profile.fullName };
  }

  function signOut(redirectTo = 'index.html') {
    window.FQStore.signOut();
    window.location.replace(redirectTo);
  }

  async function requireAuth({ requireAdmin = false } = {}) {
    const sessionProfile = window.FQStore.getSession();
    const profile = sessionProfile
      ? { ...sessionProfile, full_name: sessionProfile.fullName }
      : null;
    if (!profile) {
      window.location.replace('index.html');
      return null;
    }
    if (!profile.isActive) {
      window.FQStore.signOut();
      window.location.replace('index.html?error=inactive');
      return null;
    }
    if (requireAdmin && profile.role !== 'admin') {
      window.location.replace('dashboard.html');
      return null;
    }
    return { client: null, session: profile.id, profile };
  }

  function bindLogoutButtons() {
    document.querySelectorAll('[data-logout]').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        window.FQSound?.click();
        signOut('index.html');
      });
    });
  }

  async function initLoginPage() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    const alertBox = document.getElementById('loginAlert');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const togglePw = document.getElementById('togglePassword');
    const submitBtn = document.getElementById('loginSubmit');

    const showAlert = (message, type = 'error') => {
      alertBox.textContent = message;
      alertBox.className = `fq-alert fq-alert-${type} show`;
    };

    const params = new URLSearchParams(window.location.search);
    if (params.get('error') === 'inactive') {
      showAlert('This account is currently inactive. Please reach out to the admin.');
    }

    togglePw?.addEventListener('click', () => {
      const hidden = passwordInput.type === 'password';
      passwordInput.type = hidden ? 'text' : 'password';
      togglePw.textContent = hidden ? '🙈' : '👁️';
      togglePw.setAttribute('aria-label', hidden ? 'Hide password' : 'Show password');
    });

    const existing = window.FQStore.getSession();
    if (existing) {
      window.location.replace(existing.role === 'admin' ? 'admin.html' : 'dashboard.html');
      return;
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      alertBox.className = 'fq-alert';
      window.FQSound?.click();

      submitBtn.disabled = true;
      submitBtn.textContent = 'Opening your quest... ✨';

      try {
        const profile = signIn(usernameInput.value, passwordInput.value);
        window.FQSound?.match();
        showAlert(`Welcome back, ${profile.fullName}! Redirecting...`, 'success');
        setTimeout(() => {
          window.location.replace(profile.role === 'admin' ? 'admin.html' : 'dashboard.html');
        }, 420);
      } catch (error) {
        window.FQSound?.error();
        showAlert(error.message || 'Could not log in right now.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Start My Adventure 💖';
      }
    });
  }

  window.FQAuth = {
    signIn,
    signOut,
    requireAuth,
    bindLogoutButtons
  };

  document.addEventListener('DOMContentLoaded', () => {
    bindLogoutButtons();
    initLoginPage();
  });
})();
