import { CONFIG } from '../config.js';
import { STRINGS } from '../strings.ar.js';

/**
 * Manages the Level 4 once-per-run fake "Page Not Responding" freeze.
 * Uses a state flag and non-blocking timer for exactly 2 seconds;
 * never triggers while paused or hidden.
 */
export function createFakeFreezeController({ audio, titleController, narrator, onFreezeEnded }) {
  let timeoutId = null;
  let dialogEl = null;

  function removeDialog() {
    if (dialogEl && dialogEl.parentNode) {
      dialogEl.parentNode.removeChild(dialogEl);
    }
    dialogEl = null;
  }

  function showDialog() {
    removeDialog();
    const overlay = document.createElement('div');
    overlay.className = 'fake-freeze-overlay';
    overlay.setAttribute('role', 'alertdialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
      <div class="os-dialog">
        <div class="os-dialog-bar">
          <span>${STRINGS.FAKE_FREEZE.title}</span>
          <span aria-hidden="true">×</span>
        </div>
        <div class="os-dialog-body">${STRINGS.FAKE_FREEZE.message}</div>
        <div class="os-dialog-actions">
          <button type="button" class="os-dialog-btn">${STRINGS.FAKE_FREEZE.waitButton}</button>
          <button type="button" class="os-dialog-btn">${STRINGS.FAKE_FREEZE.closeButton}</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    dialogEl = overlay;
  }

  return {
    maybeTrigger(state) {
      if (
        state.mode !== 'story' ||
        state.levelNumber !== 4 ||
        state.meta.fakeFreezeTriggered ||
        state.meta.isFakeFrozen ||
        state.paused ||
        state.screen !== 'playing' ||
        (typeof document !== 'undefined' && document.hidden) ||
        state.levelTime < CONFIG.META.fakeFreezeTriggerDelaySec
      ) {
        return;
      }

      state.meta.fakeFreezeTriggered = true;
      state.meta.isFakeFrozen = true;

      audio.playFreeze();
      showDialog();
      titleController.update(state, { force: true });

      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      timeoutId = setTimeout(() => {
        timeoutId = null;
        removeDialog();
        state.meta.isFakeFrozen = false;
        narrator.sayText(state, STRINGS.FAKE_FREEZE.recoveredNote, 4.5);
        titleController.update(state, { force: true });
        onFreezeEnded?.();
      }, CONFIG.META.fakeFreezeMs);
    },
    cancel(state) {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      removeDialog();
      if (state) {
        state.meta.isFakeFrozen = false;
      }
    },
  };
}
