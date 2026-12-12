import { CONFIG } from '../config.js';

/**
 * Fixed-timestep (60 FPS) simulation loop with delta clamping,
 * pause/tab-switch time safety, and interpolation alpha.
 */
export function createGameLoop({ onUpdate, onRender }) {
  let rafId = null;
  let running = false;
  let lastTimestamp = 0;
  let accumulator = 0;

  function tick(timestamp) {
    if (!running) {
      return;
    }

    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
    }

    // Clamp raw frame delta so tab switches or hiccups never cause huge jumps
    const rawDt = Math.max(0, (timestamp - lastTimestamp) / 1000);
    const clampedDt = Math.min(rawDt, CONFIG.MAX_FRAME_DT);
    lastTimestamp = timestamp;
    accumulator += clampedDt;

    let steps = 0;
    while (accumulator >= CONFIG.FIXED_DT && steps < CONFIG.MAX_STEPS_PER_FRAME) {
      onUpdate(CONFIG.FIXED_DT);
      accumulator -= CONFIG.FIXED_DT;
      steps += 1;
    }

    // Drop excess accumulated time if frame rate fell severely behind
    if (steps >= CONFIG.MAX_STEPS_PER_FRAME) {
      accumulator = 0;
    }

    const alpha = accumulator / CONFIG.FIXED_DT;
    onRender(alpha);

    if (running) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  return {
    start() {
      if (running) {
        return;
      }
      running = true;
      lastTimestamp = 0;
      accumulator = 0;
      rafId = window.requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTimestamp = 0;
      accumulator = 0;
    },
    resetClock() {
      lastTimestamp = 0;
      accumulator = 0;
    },
    isRunning() {
      return running;
    },
  };
}
