import { describe, it, expect } from 'vitest';
import { getLevelDefinition, loadLevelIntoState } from '../src/game/levels/index.js';
import { createInitialState } from '../src/core/state.js';

describe('level loader and endless wave generator', () => {
  it('loads all 5 story levels with valid themes, enemies, and objectives', () => {
    for (let lvl = 1; lvl <= 5; lvl += 1) {
      const def = getLevelDefinition('story', lvl);
      expect(def.id).toBe(lvl);
      expect(def.theme).toBe(lvl);
      expect(def.linksRequired).toBeGreaterThanOrEqual(4);
      expect(def.createEnemies().length).toBeGreaterThan(0);
    }
  });

  it('initializes level 3 floor tiles and level 4 broken table rows', () => {
    const state = createInitialState({});
    loadLevelIntoState(state, 'story', 3);
    expect(state.floorTiles.length).toBeGreaterThan(0);
    expect(state.brokenTableRows).toHaveLength(0);

    loadLevelIntoState(state, 'story', 4);
    expect(state.brokenTableRows.length).toBeGreaterThan(0);
    expect(state.floorTiles).toHaveLength(0);
  });

  it('scales endless mode waves smoothly with increasing enemy variety', () => {
    const wave1 = getLevelDefinition('endless', 1);
    const wave6 = getLevelDefinition('endless', 6);
    expect(wave6.linksRequired).toBeGreaterThanOrEqual(wave1.linksRequired);
    expect(wave6.createEnemies().length).toBeGreaterThan(wave1.createEnemies().length);
  });
});
