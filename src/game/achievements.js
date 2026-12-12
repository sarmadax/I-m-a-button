import { STRINGS } from '../strings.ar.js';

export const ACHIEVEMENT_IDS = [
  'first_link',
  'first_dash',
  'untouched_level',
  'tab_wanderer',
  'resize_tinkerer',
  'freeze_survivor',
  'escaped_browser',
  'endless_5',
];

/**
 * Pure achievement evaluation helper. Returns newly unlocked achievement IDs.
 * @param {Set<string>} unlockedSet
 * @param {object} event
 * @returns {string[]}
 */
export function evaluateAchievements(unlockedSet, event) {
  const newlyUnlocked = [];

  function grant(id) {
    if (!unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlocked.push(id);
    }
  }

  switch (event.type) {
    case 'link_collected':
      grant('first_link');
      break;
    case 'dash':
      grant('first_dash');
      break;
    case 'level_clear':
      if (!event.tookDamage) {
        grant('untouched_level');
      }
      if (event.levelNumber >= 5) {
        grant('escaped_browser');
      }
      break;
    case 'tab_return':
      grant('tab_wanderer');
      break;
    case 'resize':
      grant('resize_tinkerer');
      break;
    case 'fake_freeze_end':
      grant('freeze_survivor');
      break;
    case 'endless_wave':
      if (event.wave >= 5) {
        grant('endless_5');
      }
      break;
    default:
      break;
  }

  return newlyUnlocked;
}

/**
 * Looks up localized title and description for an achievement ID.
 * @param {string} id
 * @returns {{id:string, title:string, desc:string}}
 */
export function getAchievementInfo(id) {
  const entry = STRINGS.ACHIEVEMENTS.list[id];
  return {
    id,
    title: entry ? entry.title : id,
    desc: entry ? entry.desc : '',
  };
}
