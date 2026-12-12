import { CONFIG } from '../config.js';

/**
 * Creates the single authoritative game state object. No hidden mutable globals exist elsewhere.
 * @param {object} saveData
 * @returns {object}
 */
export function createInitialState(saveData) {
  return {
    screen: 'start', // 'start' | 'howto' | 'settings' | 'playing' | 'paused' | 'levelclear' | 'gameover' | 'ending'
    mode: 'story', // 'story' | 'endless'
    paused: false,
    pauseReason: null, // 'user' | 'tab' | null

    levelNumber: 1,
    endlessWave: 1,
    levelTheme: 1,

    score: 0,
    bestScore: saveData.bestScore || 0,
    endlessBestWave: saveData.endlessBestWave || 0,
    endlessUnlocked: Boolean(saveData.endlessUnlocked),
    achievements: new Set(saveData.achievements || []),

    settings: {
      muted: Boolean(saveData.muted),
      reducedMotion: Boolean(saveData.reducedMotion),
      digitsMode: saveData.digitsMode === 'western' ? 'western' : 'arabic',
    },

    // Active play timers (in seconds)
    levelTime: 0,
    totalPlayTime: 0,
    tookDamageThisLevel: false,

    // Visual juice state
    hitstopTimer: 0,
    shakeTime: 0,
    shakeIntensity: 0,
    flashAlpha: 0,

    // Player entity
    player: {
      x: CONFIG.ARENA.width * 0.5,
      y: CONFIG.ARENA.height * 0.5,
      prevX: CONFIG.ARENA.width * 0.5,
      prevY: CONFIG.ARENA.height * 0.5,
      vx: 0,
      vy: 0,
      facingX: 1,
      facingY: 0,
      hp: CONFIG.PLAYER.maxHp,
      maxHp: CONFIG.PLAYER.maxHp,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      squashX: 1,
      squashY: 1,
      pressAnim: 0,
    },

    // Level objectives
    linksRequired: 4,
    linksCollected: 0,
    links: [],
    exit: {
      x: CONFIG.ARENA.width - 76,
      y: CONFIG.ARENA.height * 0.5,
      open: false,
      pulse: 0,
    },

    // Entities & environmental hazards
    enemies: [],
    particles: [],
    floorTiles: [], // Level 3 vanishing floor grid
    brokenTableRows: [], // Level 4 broken HTML table rows

    // Endless spawner state
    waveTimer: 0,

    // Fourth-wall & meta state
    meta: {
      fakeFreezeTriggered: false,
      isFakeFrozen: false,
      fakeFreezeRemainingMs: 0,
      tabSwitchCount: 0,
      resizeCount: 0,
      lastRealtimeRemarkAt: 0,
      narratorText: '',
      narratorTimer: 0,
      lastTitleUpdateMs: 0,
      lastFaviconUpdateMs: 0,
      lastFaviconTier: -1,
      endingPhase: 0, // 0: white page, 1: cursor approaches, 2: click, 3: black submitted screen
      endingTimer: 0,
    },
  };
}

/**
 * Resets player kinematics and health for a fresh run (story or endless).
 * @param {object} state
 */
export function resetRunState(state, mode = 'story') {
  state.mode = mode;
  state.levelNumber = 1;
  state.endlessWave = 1;
  state.levelTheme = 1;
  state.score = 0;
  state.levelTime = 0;
  state.totalPlayTime = 0;
  state.tookDamageThisLevel = false;
  state.paused = false;
  state.pauseReason = null;
  state.hitstopTimer = 0;
  state.shakeTime = 0;
  state.shakeIntensity = 0;
  state.flashAlpha = 0;

  state.player.hp = state.player.maxHp;
  state.player.invulnTimer = 0;
  state.player.dashTimer = 0;
  state.player.dashCooldown = 0;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.squashX = 1;
  state.player.squashY = 1;

  state.meta.fakeFreezeTriggered = false;
  state.meta.isFakeFrozen = false;
  state.meta.fakeFreezeRemainingMs = 0;
  state.meta.lastRealtimeRemarkAt = 0;
  state.meta.endingPhase = 0;
  state.meta.endingTimer = 0;
}
