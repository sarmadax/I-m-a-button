/**
 * Procedural Web Audio synthesizer and safe haptic feedback wrapper.
 * Zero external audio assets are loaded.
 */
export function createAudioSystem() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted || typeof window === 'undefined') {
      return null;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({
    freq = 440,
    endFreq = freq,
    type = 'sine',
    duration = 0.12,
    gain = 0.12,
    delay = 0,
  }) {
    const audioCtx = ensureContext();
    if (!audioCtx) {
      return;
    }

    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    setMuted(value) {
      muted = Boolean(value);
    },
    isMuted() {
      return muted;
    },
    unlock() {
      ensureContext();
    },
    playClick() {
      playTone({ freq: 520, endFreq: 320, type: 'triangle', duration: 0.06, gain: 0.09 });
    },
    playPickup() {
      playTone({ freq: 587, endFreq: 880, type: 'sine', duration: 0.11, gain: 0.13 });
      playTone({
        freq: 880,
        endFreq: 1175,
        type: 'triangle',
        duration: 0.12,
        gain: 0.09,
        delay: 0.05,
      });
    },
    playDash() {
      playTone({ freq: 340, endFreq: 760, type: 'sawtooth', duration: 0.14, gain: 0.08 });
    },
    playTelegraph() {
      playTone({ freq: 720, endFreq: 540, type: 'square', duration: 0.08, gain: 0.045 });
    },
    playHit() {
      playTone({ freq: 185, endFreq: 68, type: 'sawtooth', duration: 0.2, gain: 0.16 });
      playTone({ freq: 130, endFreq: 55, type: 'square', duration: 0.16, gain: 0.1, delay: 0.02 });
    },
    playExitOpen() {
      playTone({ freq: 440, type: 'triangle', duration: 0.14, gain: 0.11, delay: 0 });
      playTone({ freq: 554, type: 'triangle', duration: 0.14, gain: 0.11, delay: 0.07 });
      playTone({ freq: 659, type: 'triangle', duration: 0.22, gain: 0.12, delay: 0.14 });
    },
    playLevelClear() {
      playTone({ freq: 523, type: 'sine', duration: 0.12, gain: 0.12, delay: 0 });
      playTone({ freq: 659, type: 'sine', duration: 0.12, gain: 0.12, delay: 0.08 });
      playTone({ freq: 784, type: 'sine', duration: 0.16, gain: 0.13, delay: 0.16 });
      playTone({ freq: 1046, type: 'triangle', duration: 0.28, gain: 0.13, delay: 0.24 });
    },
    playAchievement() {
      playTone({ freq: 660, type: 'sine', duration: 0.1, gain: 0.09, delay: 0 });
      playTone({ freq: 990, type: 'sine', duration: 0.18, gain: 0.1, delay: 0.08 });
    },
    playFreeze() {
      playTone({ freq: 210, endFreq: 195, type: 'sawtooth', duration: 0.28, gain: 0.09 });
      playTone({ freq: 95, endFreq: 80, type: 'square', duration: 0.22, gain: 0.07, delay: 0.12 });
    },
    playEndingClick() {
      playTone({ freq: 900, endFreq: 180, type: 'square', duration: 0.09, gain: 0.15 });
      playTone({ freq: 120, endFreq: 45, type: 'sine', duration: 0.35, gain: 0.18, delay: 0.06 });
    },
  };
}

/**
 * Triggers short device vibration when supported; silently ignored otherwise.
 * @param {number|number[]} pattern
 */
export function safeVibrate(pattern) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported or blocked vibration calls
  }
}
