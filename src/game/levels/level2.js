import { CONFIG } from '../../config.js';
import { createCaptchaEnemy } from '../enemies/captcha.js';
import { createCookieEnemy } from '../enemies/cookie.js';
import { createPopupsEnemy } from '../enemies/popups.js';

export const LEVEL_2 = {
  id: 2,
  theme: 2,
  linksRequired: 5,
  playerStart: { x: 120, y: 480 },
  exitPos: { x: CONFIG.ARENA.width - 80, y: 120 },
  createEnemies() {
    return [
      createPopupsEnemy(),
      createCaptchaEnemy({ x: 350, y: 175 }),
      createCookieEnemy({ x: 760, y: 450, variant: 'crumb' }),
    ];
  },
};
