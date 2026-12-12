import { describe, it, expect } from 'vitest';
import { CONFIG } from '../src/config.js';
import { calculateLevelClearBonus, spawnLinkPickups } from '../src/game/pickups.js';
import { fmt } from '../src/strings.ar.js';

describe('scoring and pickups', () => {
  it('awards no-hit bonus only when level is cleared without damage', () => {
    const cleanScore = calculateLevelClearBonus(false, 2);
    const damagedScore = calculateLevelClearBonus(true, 2);

    expect(cleanScore - damagedScore).toBe(CONFIG.PICKUPS.noHitLevelBonus);
    expect(damagedScore).toBe(CONFIG.PICKUPS.levelClearBonus + 2 * 50);
  });

  it('spawns exact requested number of links at safe distance from player start', () => {
    const links = spawnLinkPickups(6, 120, 300, CONFIG.ARENA);
    expect(links).toHaveLength(6);
    for (const link of links) {
      expect(link.collected).toBe(false);
      expect(link.x).toBeGreaterThanOrEqual(CONFIG.ARENA.padding);
      expect(link.x).toBeLessThanOrEqual(CONFIG.ARENA.width - CONFIG.ARENA.padding);
    }
  });

  it('formats digits according to Arabic-Indic or Western setting', () => {
    expect(fmt(1405, 'arabic')).toBe('١٤٠٥');
    expect(fmt(1405, 'western')).toBe('1405');
  });
});
