import { CONFIG } from '../config.js';

const DEFAULT_SETTINGS = {
  bestScore: 0,
  endlessBestWave: 0,
  endlessUnlocked: false,
  achievements: [],
  muted: false,
  reducedMotion: false,
  digitsMode: 'arabic',
};

/**
 * Detects OS reduced-motion preference safely even outside browser environments.
 * @returns {boolean}
 */
export function detectSystemReducedMotion() {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

/**
 * Loads persistent game preferences and scores from localStorage safely.
 * @returns {typeof DEFAULT_SETTINGS}
 */
export function loadSaveData() {
  const fallback = {
    ...DEFAULT_SETTINGS,
    reducedMotion: detectSystemReducedMotion(),
  };

  try {
    if (typeof localStorage === 'undefined') {
      return fallback;
    }
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return {
      bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, parsed.bestScore) : 0,
      endlessBestWave: Number.isFinite(parsed.endlessBestWave)
        ? Math.max(0, parsed.endlessBestWave)
        : 0,
      endlessUnlocked: Boolean(parsed.endlessUnlocked),
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements.filter((id) => typeof id === 'string')
        : [],
      muted: Boolean(parsed.muted),
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : fallback.reducedMotion,
      digitsMode: parsed.digitsMode === 'western' ? 'western' : 'arabic',
    };
  } catch {
    return fallback;
  }
}

/**
 * Persists save data to localStorage safely.
 * @param {typeof DEFAULT_SETTINGS} data
 * @returns {boolean}
 */
export function saveGameData(data) {
  try {
    if (typeof localStorage === 'undefined') {
      return false;
    }
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/**
 * Resets persistent save data to defaults.
 * @returns {typeof DEFAULT_SETTINGS}
 */
export function clearSaveData() {
  const fresh = {
    ...DEFAULT_SETTINGS,
    reducedMotion: detectSystemReducedMotion(),
  };
  saveGameData(fresh);
  return fresh;
}
