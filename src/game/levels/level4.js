import { CONFIG } from '../../config.js';
import { createLoadingBarEnemy } from '../enemies/loadingbar.js';
import { createNotRespondingEnemy } from '../enemies/notresponding.js';

/**
 * Generates Level 4 broken HTML table rows that telegraph and slide horizontally,
 * creating shifting barriers and narrow corridors.
 */
export function createLevel4BrokenTableRows() {
  const rowH = CONFIG.LEVEL_MECHANICS.level4TableRowHeight;
  return [
    {
      x: 240,
      y: 120,
      width: 240,
      height: 22,
      baseX: 240,
      shiftOffset: 170,
      phase: 'idle', // 'idle' | 'telegraph' | 'shifting'
      timer: 2.0,
      dir: 1,
    },
    {
      x: 470,
      y: 290,
      width: 260,
      height: 22,
      baseX: 470,
      shiftOffset: -190,
      phase: 'idle',
      timer: 3.1,
      dir: -1,
    },
    {
      x: 280,
      y: 440,
      width: 250,
      height: 22,
      baseX: 280,
      shiftOffset: 180,
      phase: 'idle',
      timer: 1.4,
      dir: 1,
      rowHeight: rowH,
    },
  ];
}

export const LEVEL_4 = {
  id: 4,
  theme: 4,
  linksRequired: 6,
  playerStart: { x: 110, y: 110 },
  exitPos: { x: CONFIG.ARENA.width - 74, y: CONFIG.ARENA.height - 90 },
  createEnemies() {
    return [
      createNotRespondingEnemy({ x: 520, y: 170 }),
      createNotRespondingEnemy({ x: 640, y: 390 }),
      createLoadingBarEnemy({ y: 240, fromLeft: false }),
    ];
  },
  createBrokenTableRows: createLevel4BrokenTableRows,
};
