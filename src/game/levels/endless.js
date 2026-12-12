import { CONFIG } from '../../config.js';
import { createAdminEnemy } from '../enemies/admin.js';
import { createCaptchaEnemy } from '../enemies/captcha.js';
import { createCookieEnemy } from '../enemies/cookie.js';
import { createLoadingBarEnemy } from '../enemies/loadingbar.js';
import { createNotRespondingEnemy } from '../enemies/notresponding.js';
import { createPopupsEnemy } from '../enemies/popups.js';

/**
 * Generates an escalating wave definition for Endless mode.
 * Pure data-driven generator tested by Vitest.
 * @param {number} wave
 */
export function buildEndlessWave(wave) {
  const safeWave = Math.max(1, Math.floor(wave));
  const linksRequired = Math.min(9, 4 + Math.floor((safeWave - 1) / 2));
  const theme = ((safeWave - 1) % 5) + 1;

  return {
    id: safeWave,
    theme,
    linksRequired,
    playerStart: { x: 120, y: CONFIG.ARENA.height * 0.5 },
    exitPos: { x: CONFIG.ARENA.width - 74, y: CONFIG.ARENA.height * 0.5 },
    createEnemies() {
      const enemies = [
        createCookieEnemy({ x: 520, y: 140, variant: 'crumb' }),
      ];

      if (safeWave >= 2) {
        enemies.push(createPopupsEnemy());
      }
      if (safeWave >= 3) {
        enemies.push(createLoadingBarEnemy({ y: 220, fromLeft: safeWave % 2 === 0 }));
      }
      if (safeWave >= 4) {
        enemies.push(createNotRespondingEnemy({ x: 620, y: 420 }));
      }
      if (safeWave >= 5) {
        enemies.push(createCaptchaEnemy({ x: 340, y: 170 }));
      }
      if (safeWave >= 6) {
        enemies.push(createAdminEnemy({ x: CONFIG.ARENA.width - 140, y: 120 }));
      }
      if (safeWave >= 7) {
        enemies.push(createCookieEnemy({ x: 700, y: 460, variant: 'crumb' }));
      }

      return enemies;
    },
  };
}
