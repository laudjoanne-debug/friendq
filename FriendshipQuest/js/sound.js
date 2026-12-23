/* ==========================================================================
   FRIENDSHIP QUEST — Optional Web Audio Sound Effects & Ambient UI Helpers
   Uses synthesized pastel chimes so no external MP3 files are required.
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'fq_sound_enabled';
  let audioCtx = null;
  let enabled = localStorage.getItem(STORAGE_KEY) !== 'false';

  function getCtx() {
    if (!enabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freq, duration = 0.12, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const FQSound = {
    isEnabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      localStorage.setItem(STORAGE_KEY, String(enabled));
      if (enabled) this.click();
      return enabled;
    },
    bindToggle(btn) {
      if (!btn) return;
      const sync = () => {
        btn.textContent = enabled ? '🔊' : '🔇';
        btn.setAttribute('aria-label', enabled ? 'Mute sound effects' : 'Enable sound effects');
        btn.setAttribute('title', enabled ? 'Sound On' : 'Sound Off');
      };
      sync();
      btn.addEventListener('click', () => {
        this.toggle();
        sync();
      });
    },
    click() {
      tone(660, 0.06, 'triangle', 0.06);
    },
    flip() {
      tone(520, 0.07, 'sine', 0.06);
      tone(700, 0.06, 'sine', 0.04, 0.03);
    },
    match() {
      tone(523.25, 0.14, 'triangle', 0.08, 0);
      tone(659.25, 0.14, 'triangle', 0.08, 0.08);
      tone(783.99, 0.22, 'sine', 0.09, 0.16);
    },
    mismatch() {
      tone(290, 0.12, 'sine', 0.06, 0);
      tone(240, 0.14, 'sine', 0.05, 0.09);
    },
    jump() {
      tone(420, 0.08, 'triangle', 0.07, 0);
      tone(640, 0.1, 'sine', 0.06, 0.04);
    },
    flap() {
      tone(480, 0.06, 'sine', 0.06, 0);
      tone(600, 0.05, 'triangle', 0.04, 0.03);
    },
    point() {
      tone(880, 0.09, 'sine', 0.06, 0);
    },
    hit() {
      tone(190, 0.16, 'sawtooth', 0.05, 0);
      tone(125, 0.22, 'triangle', 0.07, 0.06);
    },
    place() {
      tone(580, 0.06, 'sine', 0.05, 0);
    },
    error() {
      tone(220, 0.12, 'triangle', 0.06, 0);
    },
    envelope() {
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
        tone(f, 0.26, 'sine', 0.07, i * 0.09);
      });
    },
    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const delays = [0, 0.1, 0.2, 0.3, 0.45, 0.56];
      notes.forEach((f, i) => tone(f, i === 5 ? 0.42 : 0.18, 'triangle', 0.09, delays[i]));
    }
  };

  // Shared UI helpers (ambient background, toast, confetti)
  const FQUI = {
    mountAmbient() {
      if (document.querySelector('.fq-ambient')) return;
      const layer = document.createElement('div');
      layer.className = 'fq-ambient';
      layer.setAttribute('aria-hidden', 'true');

      const clouds = [
        { left: '4%', top: '8%', w: '150px', dur: '26s' },
        { left: '72%', top: '12%', w: '180px', dur: '34s' },
        { left: '58%', top: '72%', w: '165px', dur: '30s' }
      ];
      clouds.forEach((c) => {
        const el = document.createElement('div');
        el.className = 'fq-cloud';
        el.style.left = c.left;
        el.style.top = c.top;
        el.style.setProperty('--w', c.w);
        el.style.setProperty('--dur', c.dur);
        layer.appendChild(el);
      });

      const floaters = [
        { emoji: '💗', left: '6%', top: '24%', size: '1.25rem', dur: '11s', delay: '0s' },
        { emoji: '✨', left: '90%', top: '28%', size: '1.35rem', dur: '9s', delay: '-2s' },
        { emoji: '🌸', left: '12%', top: '76%', size: '1.3rem', dur: '13s', delay: '-4s' },
        { emoji: '⭐', left: '84%', top: '68%', size: '1.15rem', dur: '10s', delay: '-1s' },
        { emoji: '💌', left: '88%', top: '88%', size: '1.2rem', dur: '14s', delay: '-3s' },
        { emoji: '🌷', left: '4%', top: '54%', size: '1.15rem', dur: '12s', delay: '-5s' }
      ];
      floaters.forEach((f) => {
        const el = document.createElement('span');
        el.className = 'fq-floater';
        el.textContent = f.emoji;
        el.style.left = f.left;
        el.style.top = f.top;
        el.style.fontSize = f.size;
        el.style.setProperty('--dur', f.dur);
        el.style.setProperty('--delay', f.delay);
        layer.appendChild(el);
      });

      document.body.prepend(layer);
    },

    toast(message, duration = 2800) {
      let el = document.querySelector('.fq-toast');
      if (!el) {
        el = document.createElement('div');
        el.className = 'fq-toast';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
      }
      el.textContent = message;
      el.classList.add('show');
      clearTimeout(el._timer);
      el._timer = setTimeout(() => el.classList.remove('show'), duration);
    },

    celebrate(count = 28) {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
      let layer = document.querySelector('.fq-confetti-layer');
      if (!layer) {
        layer = document.createElement('div');
        layer.className = 'fq-confetti-layer';
        layer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(layer);
      }
      const symbols = ['💗', '✨', '🌸', '⭐', '💜', '🎀', '🦋', '🌟'];
      for (let i = 0; i < count; i++) {
        const p = document.createElement('span');
        p.className = 'fq-confetti-piece';
        p.textContent = symbols[i % symbols.length];
        p.style.left = Math.random() * 96 + 2 + 'vw';
        p.style.fontSize = 1 + Math.random() * 0.9 + 'rem';
        p.style.setProperty('--fall-dur', 2 + Math.random() * 1.8 + 's');
        p.style.animationDelay = Math.random() * 0.5 + 's';
        layer.appendChild(p);
        setTimeout(() => p.remove(), 4600);
      }
    }
  };

  window.FQSound = FQSound;
  window.FQUI = FQUI;

  document.addEventListener('DOMContentLoaded', () => {
    FQUI.mountAmbient();
    document.querySelectorAll('[data-sound-toggle]').forEach((btn) => FQSound.bindToggle(btn));
  });
})();
