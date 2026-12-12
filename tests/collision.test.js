import { describe, it, expect } from 'vitest';
import {
  circleIntersectsCircle,
  circleIntersectsRect,
  clampToArena,
  distanceBetween,
} from '../src/game/collision.js';

describe('collision helpers', () => {
  it('detects overlapping circles and rejects separated circles', () => {
    expect(
      circleIntersectsCircle({ x: 10, y: 10, radius: 15 }, { x: 25, y: 10, radius: 10 })
    ).toBe(true);
    expect(
      circleIntersectsCircle({ x: 0, y: 0, radius: 10 }, { x: 40, y: 0, radius: 10 })
    ).toBe(false);
  });

  it('detects circle-rect overlap accurately at corners and edges', () => {
    const rect = { x: 100, y: 100, width: 80, height: 40 };
    expect(circleIntersectsRect({ x: 92, y: 120, radius: 10 }, rect)).toBe(true);
    expect(circleIntersectsRect({ x: 80, y: 80, radius: 10 }, rect)).toBe(false);
  });

  it('clamps entities inside arena bounds and reports wall contact', () => {
    const arena = { width: 960, height: 600, padding: 26 };
    const inside = clampToArena(300, 300, 20, arena);
    expect(inside).toEqual({ x: 300, y: 300, hitWall: false });

    const outLeft = clampToArena(10, 300, 20, arena);
    expect(outLeft).toEqual({ x: 46, y: 300, hitWall: true });

    const outBottom = clampToArena(300, 595, 20, arena);
    expect(outBottom).toEqual({ x: 300, y: 554, hitWall: true });
  });

  it('computes Euclidean distance cleanly', () => {
    expect(distanceBetween(0, 0, 3, 4)).toBe(5);
  });
});
