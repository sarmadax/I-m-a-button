import { CONFIG } from '../config.js';
import { fmt, STRINGS } from '../strings.ar.js';

/**
 * Single authoritative owner of document.title.
 * Enforces priority rules and guarantees titles never flicker faster than once per second.
 */
export function createTitleController() {
  let lastUpdateMs = 0;
  let currentPriority = 0;
  let currentText = STRINGS.TITLES.menu;

  function computeTitle(state, overrideEvent = null) {
    const digits = state.settings.digitsMode;

    if (overrideEvent === 'hidden') {
      const lines = STRINGS.TAB_SWITCH_TITLES;
      const index = state.meta.tabSwitchCount % lines.length;
      return { text: lines[index], priority: 4 };
    }

    if (state.meta.isFakeFrozen) {
      return { text: STRINGS.TITLES.fakeFreeze, priority: 4 };
    }

    if (state.screen === 'ending') {
      return { text: STRINGS.TITLES.ending, priority: 3 };
    }

    if (state.screen === 'gameover') {
      return { text: STRINGS.TITLES.gameOver, priority: 3 };
    }

    if (state.screen === 'paused' || state.paused) {
      return { text: STRINGS.TITLES.paused, priority: 3 };
    }

    if (state.screen === 'playing') {
      if (state.player.hp <= 1) {
        return { text: STRINGS.TITLES.lowHp, priority: 2 };
      }
      if (state.mode === 'endless') {
        return {
          text: STRINGS.TITLES.endless(
            fmt(state.endlessWave, digits),
            fmt(state.player.hp, digits),
            fmt(state.player.maxHp, digits)
          ),
          priority: 1,
        };
      }
      const levelInfo = STRINGS.LEVELS[state.levelNumber] || STRINGS.LEVELS[1];
      return {
        text: STRINGS.TITLES.playingNormal(
          levelInfo.tabName,
          fmt(state.player.hp, digits),
          fmt(state.player.maxHp, digits)
        ),
        priority: 1,
      };
    }

    return { text: STRINGS.TITLES.menu, priority: 0 };
  }

  return {
    update(state, { force = false, event = null } = {}) {
      if (typeof document === 'undefined') {
        return;
      }
      const now = Date.now();
      const { text, priority } = computeTitle(state, event);

      if (text === currentText) {
        return;
      }

      const elapsed = now - lastUpdateMs;
      // Never flicker more than once per second unless explicit urgent tab-hide event
      if (!force && elapsed < CONFIG.META.titleThrottleMs && priority <= currentPriority) {
        return;
      }

      if (elapsed < CONFIG.META.titleThrottleMs && !force) {
        return;
      }

      document.title = text;
      currentText = text;
      currentPriority = priority;
      lastUpdateMs = now;
    },
    forceHiddenTitle(state) {
      if (typeof document === 'undefined') {
        return;
      }
      const { text, priority } = computeTitle(state, 'hidden');
      document.title = text;
      currentText = text;
      currentPriority = priority;
      lastUpdateMs = Date.now();
    },
  };
}
