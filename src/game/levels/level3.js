import { CONFIG } from '../../config.js';
import { createLoadingBarEnemy } from '../enemies/loadingbar.js';
import { createPopupsEnemy } from '../enemies/popups.js';

/**
 * Generates Level 3 vanishing 404 floor tiles arranged in safe + cycling grid slots.
 */
export function createLevel3FloorTiles() {
  const size = CONFIG.LEVEL_MECHANICS.level3TileSize;
  const cols = Math.floor((CONFIG.ARENA.width - CONFIG.ARENA.padding * 2) / size);
  const rows = Math.floor((CONFIG.ARENA.height - CONFIG.ARENA.padding * 2) / size);
  const tiles = [];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      // Keep starting and exit corners permanently solid for fairness
      const isStartSafe = c <= 1 && r === Math.floor(rows / 2);
      const isExitSafe = c >= cols - 2 && r === Math.floor(rows / 2);
      if (isStartSafe || isExitSafe) {
        continue;
      }
      if ((r + c) % 2 === 1) {
        tiles.push({
          x: CONFIG.ARENA.padding + c * size + 8,
          y: CONFIG.ARENA.padding + r * size + 8,
          width: size - 16,
          height: size - 16,
          phase: 'solid', // 'solid' | 'telegraph' | 'vanished'
          timer: 1.5 + ((r * 3 + c) % 5) * 0.7,
        });
      }
    }
  }
  return tiles;
}

export const LEVEL_3 = {
  id: 3,
  theme: 3,
  linksRequired: 5,
  playerStart: { x: 100, y: 300 },
  exitPos: { x: CONFIG.ARENA.width - 74, y: 300 },
  createEnemies() {
    return [
      createLoadingBarEnemy({ y: 170, fromLeft: true }),
      createLoadingBarEnemy({ y: 410, fromLeft: false }),
      createPopupsEnemy(),
    ];
  },
  createFloorTiles: createLevel3FloorTiles,
};
