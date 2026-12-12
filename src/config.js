/**
 * Central configuration for all tunable gameplay, physics, enemy, and meta parameters.
 */
export const CONFIG = {
  FIXED_DT: 1 / 60,
  MAX_FRAME_DT: 0.05,
  MAX_STEPS_PER_FRAME: 5,

  ARENA: {
    width: 960,
    height: 600,
    padding: 26,
  },

  PLAYER: {
    width: 58,
    height: 36,
    radius: 21,
    maxSpeed: 315,
    accel: 2250,
    friction: 11,
    maxHp: 5,
    hitInvulnSec: 1.25,
    dashCooldownSec: 2.5,
    dashDurationSec: 0.16,
    dashInvulnSec: 0.5,
    dashSpeed: 780,
    hitstopSec: 0.055,
    shakeDecay: 16,
  },

  PICKUPS: {
    radius: 17,
    linkScore: 100,
    levelClearBonus: 350,
    noHitLevelBonus: 250,
    dashDodgeScore: 30,
  },

  EXIT: {
    width: 54,
    height: 62,
    radius: 26,
  },

  ENEMIES: {
    cookie: {
      radius: 24,
      speed: 145,
      chargeSpeed: 350,
      telegraphSec: 0.65,
      chargeDurationSec: 0.45,
      cooldownSec: 2.2,
      bannerHeight: 48,
      bannerTelegraphSec: 0.9,
      bannerActiveSec: 1.8,
    },
    captcha: {
      cellSize: 82,
      gridCols: 3,
      gridRows: 3,
      telegraphSec: 1.15,
      activeSec: 0.9,
      cooldownSec: 2.6,
      scannerSpeed: 135,
      scannerRadius: 20,
    },
    popups: {
      width: 176,
      height: 112,
      telegraphSec: 0.95,
      activeSec: 3.4,
      spawnIntervalSec: 3.1,
      blastRadius: 88,
    },
    loadingbar: {
      height: 30,
      width: 220,
      telegraphSec: 1.0,
      dashSpeed: 540,
      cooldownSec: 2.3,
    },
    notresponding: {
      width: 148,
      height: 92,
      speed: 110,
      auraRadius: 92,
      telegraphSec: 0.95,
      pulseActiveSec: 0.55,
      cooldownSec: 2.7,
      slowFactor: 0.55,
    },
    admin: {
      radius: 25,
      speed: 155,
      strikeRadius: 72,
      telegraphSec: 0.85,
      strikeActiveSec: 0.35,
      cooldownSec: 1.85,
      banWaveIntervalSec: 4.5,
    },
  },

  LEVEL_MECHANICS: {
    level3TileSize: 100,
    level3VanishTelegraphSec: 1.25,
    level3VanishDurationSec: 3.0,
    level3CycleSec: 2.4,
    level4TableRowHeight: 74,
    level4ShiftTelegraphSec: 1.15,
    level4ShiftCooldownSec: 4.2,
  },

  META: {
    titleThrottleMs: 1000,
    faviconThrottleMs: 1000,
    resizeDebounceMs: 350,
    fakeFreezeMs: 2000,
    fakeFreezeTriggerDelaySec: 4.5,
    narratorDisplaySec: 4.8,
    realtimeRemarkFirstSec: 45,
    realtimeRemarkCooldownSec: 55,
    toastDurationSec: 4.2,
  },

  STORAGE_KEY: 'ana_zirr_save_v1',
};
