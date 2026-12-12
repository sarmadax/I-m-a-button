import { CONFIG } from '../../config.js';
import { createAdminEnemy } from '../enemies/admin.js';
import { createCaptchaEnemy } from '../enemies/captcha.js';
import { createCookieEnemy } from '../enemies/cookie.js';
import { createLoadingBarEnemy } from '../enemies/loadingbar.js';

export const LEVEL_5 = {
  id: 5,
  theme: 5,
  linksRequired: 6,
  playerStart: { x: 120, y: 300 },
  exitPos: { x: CONFIG.ARENA.width - 74, y: 300 },
  createEnemies() {
    return [
      createAdminEnemy({ x: CONFIG.ARENA.width - 150, y: 160 }),
      createCaptchaEnemy({ x: 350, y: 180 }),
      createLoadingBarEnemy({ y: 455, fromLeft: true }),
      createCookieEnemy({ x: 680, y: 460, variant: 'crumb' }),
    ];
  },
};
