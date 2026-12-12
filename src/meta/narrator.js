import { CONFIG } from '../config.js';
import { fmt, STRINGS } from '../strings.ar.js';

/**
 * Controls the page's sarcastic voice, line selection, and real-time elapsed play remarks.
 */
export function createNarrator() {
  const lastIndexByGroup = new Map();

  function pickLine(groupName) {
    const pool = STRINGS.NARRATOR_LINES[groupName];
    if (!pool || pool.length === 0) {
      return '';
    }
    const prevIdx = lastIndexByGroup.get(groupName) ?? -1;
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === prevIdx) {
      idx = (idx + 1) % pool.length;
    }
    lastIndexByGroup.set(groupName, idx);
    return pool[idx];
  }

  return {
    say(state, groupName, duration = CONFIG.META.narratorDisplaySec) {
      const line = pickLine(groupName);
      if (!line) {
        return;
      }
      state.meta.narratorText = line;
      state.meta.narratorTimer = duration;
    },
    sayText(state, text, duration = CONFIG.META.narratorDisplaySec) {
      state.meta.narratorText = text;
      state.meta.narratorTimer = duration;
    },
    sayReturnFromTab(state) {
      const pool = STRINGS.TAB_RETURN_LINES;
      const line = pool[state.meta.tabSwitchCount % pool.length];
      this.sayText(state, line, 5.2);
    },
    sayResizeTaunt(state) {
      const pool = STRINGS.RESIZE_TAUNTS;
      const line = pool[state.meta.resizeCount % pool.length];
      this.sayText(state, line, 4.2);
    },
    update(state, dt) {
      if (state.meta.narratorTimer > 0) {
        state.meta.narratorTimer = Math.max(0, state.meta.narratorTimer - dt);
        if (state.meta.narratorTimer === 0) {
          state.meta.narratorText = '';
        }
      }

      // Real-time elapsed play remark only in non-critical moments
      const nonCritical =
        state.screen === 'playing' &&
        !state.paused &&
        !state.meta.isFakeFrozen &&
        state.player.hp >= 3 &&
        state.meta.narratorTimer <= 0;

      if (
        nonCritical &&
        state.totalPlayTime >= CONFIG.META.realtimeRemarkFirstSec &&
        state.totalPlayTime - state.meta.lastRealtimeRemarkAt >= CONFIG.META.realtimeRemarkCooldownSec
      ) {
        state.meta.lastRealtimeRemarkAt = state.totalPlayTime;
        const totalSec = Math.floor(state.totalPlayTime);
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        const pool = STRINGS.NARRATOR_LINES.realtimeRemark;
        const fn = pool[Math.floor(Math.random() * pool.length)];
        const digits = state.settings.digitsMode;
        const text = fn(fmt(mins, digits), fmt(secs, digits));
        this.sayText(state, text, 5.2);
      }
    },
  };
}
