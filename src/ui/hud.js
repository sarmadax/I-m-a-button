import { CONFIG } from '../config.js';
import { fmt, STRINGS } from '../strings.ar.js';

/**
 * Updates the low-occlusion HUD overlay, narrator banner, and mobile touch dash cooldown.
 */
export function createHudController(elements) {
  let lastSnapshot = '';

  return {
    render(state) {
      const digits = state.settings.digitsMode;
      const hp = state.player.hp;
      const maxHp = state.player.maxHp;

      // Update health pips
      const pips = elements.hpContainer.children;
      for (let i = 0; i < pips.length; i += 1) {
        const filled = i < hp;
        pips[i].classList.toggle('is-filled', filled && hp > 1);
        pips[i].classList.toggle('is-danger', filled && hp <= 1);
      }

      // Dash cooldown meter
      const cdRatio =
        state.player.dashCooldown > 0
          ? 1 - state.player.dashCooldown / CONFIG.PLAYER.dashCooldownSec
          : 1;
      elements.dashFill.style.transform = `scaleX(${Math.max(0, Math.min(1, cdRatio)).toFixed(3)})`;

      if (elements.touchDashBtn) {
        const cooling = state.player.dashCooldown > 0;
        elements.touchDashBtn.classList.toggle('is-cooling', cooling);
        elements.touchDashSub.textContent = cooling
          ? fmt(state.player.dashCooldown.toFixed(1), digits)
          : STRINGS.HUD.dashReady;
      }

      // Narrator text visibility
      const hasLine = Boolean(state.meta.narratorText);
      elements.narratorEl.classList.toggle('is-visible', hasLine);
      if (hasLine && elements.narratorEl.textContent !== state.meta.narratorText) {
        elements.narratorEl.textContent = state.meta.narratorText;
      }

      // Text metrics (throttled by string equality so DOM isn't dirtied unnecessarily)
      const levelLabel =
        state.mode === 'endless'
          ? `${STRINGS.HUD.endlessMode} ${fmt(state.endlessWave, digits)}`
          : `${STRINGS.HUD.level} ${fmt(state.levelNumber, digits)}/${fmt(5, digits)}`;

      const linksText = state.exit.open
        ? STRINGS.HUD.exitOpenAlert
        : `${STRINGS.HUD.links} ${fmt(state.linksCollected, digits)}/${fmt(state.linksRequired, digits)}`;

      const scoreText = `${STRINGS.HUD.score}: ${fmt(state.score, digits)}`;
      const hpText = `${fmt(hp, digits)}/${fmt(maxHp, digits)}`;
      const dashText =
        state.player.dashCooldown > 0 ? STRINGS.HUD.dashCooldown : STRINGS.HUD.dashReady;

      const snapshot = `${levelLabel}|${linksText}|${scoreText}|${hpText}|${dashText}`;
      if (snapshot !== lastSnapshot) {
        lastSnapshot = snapshot;
        elements.levelValueEl.textContent = levelLabel;
        elements.linksValueEl.textContent = linksText;
        elements.scoreValueEl.textContent = scoreText;
        elements.hpTextEl.textContent = hpText;
        elements.dashLabelEl.textContent = dashText;
      }
    },
  };
}
