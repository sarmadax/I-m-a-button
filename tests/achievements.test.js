import { describe, it, expect } from 'vitest';
import { evaluateAchievements, getAchievementInfo } from '../src/game/achievements.js';

describe('achievements system', () => {
  it('unlocks first_link and first_dash once without duplicates', () => {
    const unlocked = new Set();
    expect(evaluateAchievements(unlocked, { type: 'link_collected' })).toEqual(['first_link']);
    expect(evaluateAchievements(unlocked, { type: 'link_collected' })).toEqual([]);
    expect(evaluateAchievements(unlocked, { type: 'dash' })).toEqual(['first_dash']);
  });

  it('unlocks untouched_level only when tookDamage is false and escaped_browser on level 5', () => {
    const unlocked = new Set();
    expect(
      evaluateAchievements(unlocked, { type: 'level_clear', tookDamage: true, levelNumber: 1 })
    ).toEqual([]);
    expect(
      evaluateAchievements(unlocked, { type: 'level_clear', tookDamage: false, levelNumber: 5 })
    ).toEqual(['untouched_level', 'escaped_browser']);
  });

  it('unlocks meta and endless milestone achievements cleanly', () => {
    const unlocked = new Set();
    expect(evaluateAchievements(unlocked, { type: 'tab_return' })).toEqual(['tab_wanderer']);
    expect(evaluateAchievements(unlocked, { type: 'resize' })).toEqual(['resize_tinkerer']);
    expect(evaluateAchievements(unlocked, { type: 'fake_freeze_end' })).toEqual([
      'freeze_survivor',
    ]);
    expect(evaluateAchievements(unlocked, { type: 'endless_wave', wave: 5 })).toEqual([
      'endless_5',
    ]);

    const info = getAchievementInfo('escaped_browser');
    expect(info.title.length).toBeGreaterThan(0);
    expect(info.desc.length).toBeGreaterThan(0);
  });
});
