import { CONFIG } from '../../config.js';
import { createCookieEnemy } from '../enemies/cookie.js';

export const LEVEL_1 = {
  id: 1,
  theme: 1,
  linksRequired: 4,
  playerStart: { x: 140, y: 300 },
  exitPos: { x: CONFIG.ARENA.width - 74, y: 300 },
  createEnemies() {
    return [
      createCookieEnemy({ x: 480, y: 160, variant: 'crumb' }),
      createCookieEnemy({ x: 640, y: 440, variant: 'crumb' }),
      createCookieEnemy({ x: 480, y: 520, variant: 'banner' }),
    ];
  },
};
