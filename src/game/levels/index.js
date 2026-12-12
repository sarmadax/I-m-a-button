import { CONFIG } from '../../config.js';
import { spawnLinkPickups } from '../pickups.js';
import { LEVEL_1 } from './level1.js';
import { LEVEL_2 } from './level2.js';
import { LEVEL_3 } from './level3.js';
import { LEVEL_4 } from './level4.js';
import { LEVEL_5 } from './level5.js';
import { buildEndlessWave } from './endless.js';

const STORY_LEVELS = {
  1: LEVEL_1,
  2: LEVEL_2,
  3: LEVEL_3,
  4: LEVEL_4,
  5: LEVEL_5,
};

/**
 * Pure lookup for story or endless level definitions.
 */
export function getLevelDefinition(mode, number) {
  if (mode === 'endless') {
    return buildEndlessWave(number);
  }
  return STORY_LEVELS[number] || LEVEL_1;
}

/**
 * Loads a story level or endless wave cleanly into the centralized state object.
 */
export function loadLevelIntoState(state, mode, number) {
  const def = getLevelDefinition(mode, number);

  state.mode = mode;
  if (mode === 'endless') {
    state.endlessWave = number;
  } else {
    state.levelNumber = number;
  }
  state.levelTheme = def.theme;
  state.levelTime = 0;
  state.tookDamageThisLevel = false;

  // Reset player position and momentary physics
  state.player.x = def.playerStart.x;
  state.player.y = def.playerStart.y;
  state.player.prevX = def.playerStart.x;
  state.player.prevY = def.playerStart.y;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.dashTimer = 0;
  state.player.slowFactor = 1;

  // Objectives
  state.linksRequired = def.linksRequired;
  state.linksCollected = 0;
  state.links = spawnLinkPickups(
    def.linksRequired,
    def.playerStart.x,
    def.playerStart.y,
    CONFIG.ARENA
  );

  state.exit.x = def.exitPos.x;
  state.exit.y = def.exitPos.y;
  state.exit.open = false;
  state.exit.pulse = 0;

  // Enemies & level-specific hazards
  state.enemies = def.createEnemies();
  state.particles = [];
  state.floorTiles = def.createFloorTiles ? def.createFloorTiles() : [];
  state.brokenTableRows = def.createBrokenTableRows ? def.createBrokenTableRows() : [];

  return def;
}
