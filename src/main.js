import './styles/base.css';
import './styles/retro.css';
import './styles/levels.css';

import { CONFIG } from './config.js';
import { fmt, STRINGS } from './strings.ar.js';
import { loadSaveData, saveGameData, clearSaveData } from './core/storage.js';
import { createInitialState, resetRunState } from './core/state.js';
import { createAudioSystem, safeVibrate } from './core/audio.js';
import { createInputManager } from './core/input.js';
import { createGameLoop } from './core/loop.js';
import { updatePlayer, damagePlayer, renderPlayer } from './game/player.js';
import {
  calculateLevelClearBonus,
  updatePickupsAndExit,
  renderPickupsAndExit,
} from './game/pickups.js';
import { circleIntersectsRect } from './game/collision.js';
import { evaluateAchievements } from './game/achievements.js';
import { loadLevelIntoState } from './game/levels/index.js';
import { updateCookieEnemy, renderCookieEnemy } from './game/enemies/cookie.js';
import { updateCaptchaEnemy, renderCaptchaEnemy } from './game/enemies/captcha.js';
import { updatePopupsEnemy, renderPopupsEnemy } from './game/enemies/popups.js';
import { updateLoadingBarEnemy, renderLoadingBarEnemy } from './game/enemies/loadingbar.js';
import {
  updateNotRespondingEnemy,
  renderNotRespondingEnemy,
} from './game/enemies/notresponding.js';
import { updateAdminEnemy, renderAdminEnemy } from './game/enemies/admin.js';
import { createTitleController } from './meta/title.js';
import { createFaviconController } from './meta/favicon.js';
import { createVisibilityController } from './meta/visibility.js';
import { createFakeFreezeController } from './meta/fakefreeze.js';
import { createNarrator } from './meta/narrator.js';
import { createToastManager } from './ui/toast.js';
import { createHudController } from './ui/hud.js';
import { renderDomBackdrop, renderModalScreen, mountEndingSequence } from './ui/screens.js';

const appRoot = document.getElementById('app');
const initialSave = loadSaveData();
const state = createInitialState(initialSave);

const audio = createAudioSystem();
audio.setMuted(state.settings.muted);

const titleController = createTitleController();
const faviconController = createFaviconController();
const narrator = createNarrator();
const toasts = createToastManager();

let activeEndingCleanup = null;

function persistState() {
  saveGameData({
    bestScore: state.bestScore,
    endlessBestWave: state.endlessBestWave,
    endlessUnlocked: state.endlessUnlocked,
    achievements: Array.from(state.achievements),
    muted: state.settings.muted,
    reducedMotion: state.settings.reducedMotion,
    digitsMode: state.settings.digitsMode,
  });
}

function grantAchievement(event) {
  const unlocked = evaluateAchievements(state.achievements, event);
  if (unlocked.length === 0) {
    return;
  }
  for (const id of unlocked) {
    toasts.showAchievement(id);
  }
  audio.playAchievement();
  narrator.say(state, 'achievement');
  persistState();
}

// Build static browser shell DOM structure once; canvas stays isolated inside arena-frame
appRoot.innerHTML = `
  <header class="browser-chrome">
    <div class="browser-tabs">
      <div class="browser-dots" aria-hidden="true">
        <span class="browser-dot dot-close"></span>
        <span class="browser-dot dot-min"></span>
        <span class="browser-dot dot-max"></span>
      </div>
      <div class="browser-tab-title" id="chrome-tab-title">${STRINGS.APP_TITLE}</div>
    </div>
    <div class="browser-url-bar" id="chrome-url-bar">about:button</div>
    <div class="browser-actions">
      <button type="button" class="chrome-btn" id="chrome-mute-btn">${STRINGS.HUD.muteButton}</button>
      <button type="button" class="chrome-btn" id="chrome-pause-btn">${STRINGS.HUD.pauseButton}</button>
    </div>
  </header>

  <main class="viewport-stage">
    <div class="arena-frame" id="arena-frame">
      <div class="dom-backdrop theme-level-1" id="dom-backdrop"></div>
      <canvas class="game-canvas" id="game-canvas"></canvas>

      <div class="hud-overlay" id="hud-overlay">
        <div class="hud-top-row">
          <div class="hud-cluster tabular-nums">
            <span id="hud-level"></span>
            <span class="hud-sep" aria-hidden="true">·</span>
            <span id="hud-links"></span>
            <span class="hud-sep" aria-hidden="true">·</span>
            <span id="hud-score"></span>
          </div>

          <div class="hud-cluster tabular-nums">
            <span>${STRINGS.HUD.health}</span>
            <div class="hp-hearts" id="hud-hp-pips" aria-hidden="true">
              <span class="hp-pip"></span>
              <span class="hp-pip"></span>
              <span class="hp-pip"></span>
              <span class="hp-pip"></span>
              <span class="hp-pip"></span>
            </div>
            <span id="hud-hp-text"></span>
            <span class="hud-sep" aria-hidden="true">·</span>
            <div class="hud-dash-meter">
              <span id="hud-dash-label"></span>
              <div class="hud-dash-bar">
                <div class="hud-dash-fill" id="hud-dash-fill"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="narrator-banner" id="hud-narrator" aria-live="polite"></div>
      </div>

      <div class="touch-controls" id="touch-controls">
        <div class="virtual-joystick" id="virtual-joystick" aria-label="${STRINGS.CONTROL_HINT_TOUCH}">
          <div class="joystick-knob" id="joystick-knob"></div>
        </div>
        <button type="button" class="touch-dash-btn" id="touch-dash-btn">
          <span>${STRINGS.HUD.dashButton}</span>
          <span class="touch-dash-sub" id="touch-dash-sub"></span>
        </button>
      </div>

      <div class="screen-overlay" id="screen-overlay"></div>
    </div>
  </main>
`;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const domBackdrop = document.getElementById('dom-backdrop');
const screenOverlay = document.getElementById('screen-overlay');
const chromeTabTitle = document.getElementById('chrome-tab-title');
const chromeUrlBar = document.getElementById('chrome-url-bar');
const chromeMuteBtn = document.getElementById('chrome-mute-btn');
const chromePauseBtn = document.getElementById('chrome-pause-btn');
const touchControlsEl = document.getElementById('touch-controls');

const hud = createHudController({
  hpContainer: document.getElementById('hud-hp-pips'),
  hpTextEl: document.getElementById('hud-hp-text'),
  levelValueEl: document.getElementById('hud-level'),
  linksValueEl: document.getElementById('hud-links'),
  scoreValueEl: document.getElementById('hud-score'),
  dashLabelEl: document.getElementById('hud-dash-label'),
  dashFill: document.getElementById('hud-dash-fill'),
  narratorEl: document.getElementById('hud-narrator'),
  touchDashBtn: document.getElementById('touch-dash-btn'),
  touchDashSub: document.getElementById('touch-dash-sub'),
});

const input = createInputManager({
  onUnlockAudio: () => audio.unlock(),
});

// Enable touch joystick on coarse pointers / mobile viewports
function updateTouchVisibility() {
  const isTouch =
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.innerWidth <= 820;
  touchControlsEl.classList.toggle('is-enabled', isTouch && state.screen === 'playing');
}

input.attachTouchControls(
  document.getElementById('virtual-joystick'),
  document.getElementById('joystick-knob'),
  document.getElementById('touch-dash-btn')
);

function syncReducedMotionClass() {
  document.documentElement.classList.toggle('reduced-motion', state.settings.reducedMotion);
}
syncReducedMotionClass();

function syncBrowserChrome() {
  const key = state.mode === 'endless' ? 'endless' : state.levelNumber;
  const lvl = STRINGS.LEVELS[key] || STRINGS.LEVELS[1];
  chromeTabTitle.textContent = state.screen === 'start' ? STRINGS.APP_TITLE : lvl.tabName;
  chromeUrlBar.textContent = state.screen === 'start' ? 'about:button' : lvl.url;
  chromeMuteBtn.textContent = state.settings.muted ? STRINGS.SETTINGS.muteOn : STRINGS.HUD.muteButton;
  chromePauseBtn.style.visibility =
    state.screen === 'playing' || state.screen === 'paused' ? 'visible' : 'hidden';
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
}

const fakeFreeze = createFakeFreezeController({
  audio,
  titleController,
  narrator,
  onFreezeEnded() {
    grantAchievement({ type: 'fake_freeze_end' });
    loop.resetClock();
  },
});

const loop = createGameLoop({
  onUpdate: updateSimulation,
  onRender: renderFrame,
});

function syncScreenUI() {
  syncBrowserChrome();
  updateTouchVisibility();
  renderDomBackdrop(domBackdrop, state.levelTheme, state.settings.digitsMode);
  renderModalScreen(screenOverlay, state, screenHandlers);
  titleController.update(state, { force: true });
  faviconController.update(state.player.hp);
  hud.render(state);
}

function startStoryRun() {
  audio.unlock();
  audio.playClick();
  if (activeEndingCleanup) {
    activeEndingCleanup();
    activeEndingCleanup = null;
  }
  resetRunState(state, 'story');
  loadLevelIntoState(state, 'story', 1);
  state.screen = 'playing';
  input.setPlaying(true);
  narrator.say(state, 'levelStart');
  syncScreenUI();
  loop.start();
}

function startEndlessRun() {
  if (!state.endlessUnlocked) {
    return;
  }
  audio.unlock();
  audio.playClick();
  if (activeEndingCleanup) {
    activeEndingCleanup();
    activeEndingCleanup = null;
  }
  resetRunState(state, 'endless');
  loadLevelIntoState(state, 'endless', 1);
  state.screen = 'playing';
  input.setPlaying(true);
  narrator.say(state, 'endlessWave');
  syncScreenUI();
  loop.start();
}

function pauseGame(reason = 'user') {
  if (state.screen !== 'playing' || state.meta.isFakeFrozen) {
    return;
  }
  state.paused = true;
  state.pauseReason = reason;
  state.screen = 'paused';
  input.setPlaying(false);
  loop.stop();
  syncScreenUI();
}

function resumeGame() {
  if (state.screen !== 'paused') {
    return;
  }
  audio.playClick();
  state.paused = false;
  state.pauseReason = null;
  state.screen = 'playing';
  input.setPlaying(true);
  loop.resetClock();
  syncScreenUI();
  loop.start();
}

function triggerEnding() {
  state.screen = 'ending';
  state.endlessUnlocked = true;
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
  }
  persistState();
  input.setPlaying(false);
  loop.stop();
  syncScreenUI();
  narrator.say(state, 'ending');

  const mounted = mountEndingSequence({
    state,
    audio,
    onReplay: startStoryRun,
    onEndless: startEndlessRun,
    onMenu: returnToMenu,
  });
  activeEndingCleanup = mounted.cleanup;
}

function returnToMenu() {
  audio.playClick();
  fakeFreeze.cancel(state);
  if (activeEndingCleanup) {
    activeEndingCleanup();
    activeEndingCleanup = null;
  }
  state.paused = false;
  state.screen = 'start';
  input.setPlaying(false);
  loop.stop();
  loadLevelIntoState(state, 'story', 1);
  syncScreenUI();
  renderFrame(1);
}

const screenHandlers = {
  'start-story': startStoryRun,
  'start-endless': startEndlessRun,
  'open-howto'() {
    audio.playClick();
    state.screen = 'howto';
    syncScreenUI();
  },
  'open-settings'() {
    audio.playClick();
    state.screen = 'settings';
    syncScreenUI();
  },
  'back-menu'() {
    audio.playClick();
    state.screen = 'start';
    syncScreenUI();
  },
  resume: resumeGame,
  'restart-level'() {
    audio.playClick();
    state.paused = false;
    state.player.hp = state.player.maxHp;
    loadLevelIntoState(state, state.mode, state.mode === 'endless' ? state.endlessWave : state.levelNumber);
    state.screen = 'playing';
    input.setPlaying(true);
    syncScreenUI();
    loop.start();
  },
  'restart-run'() {
    if (state.mode === 'endless') {
      startEndlessRun();
    } else {
      startStoryRun();
    }
  },
  'next-level'() {
    audio.playClick();
    loadLevelIntoState(state, 'story', state.levelNumber + 1);
    state.screen = 'playing';
    input.setPlaying(true);
    narrator.say(state, 'levelStart');
    syncScreenUI();
    loop.start();
  },
  'go-menu': returnToMenu,
  'toggle-mute'() {
    state.settings.muted = !state.settings.muted;
    audio.setMuted(state.settings.muted);
    persistState();
    syncScreenUI();
  },
  'toggle-motion'() {
    state.settings.reducedMotion = !state.settings.reducedMotion;
    syncReducedMotionClass();
    persistState();
    syncScreenUI();
  },
  'toggle-digits'() {
    state.settings.digitsMode = state.settings.digitsMode === 'arabic' ? 'western' : 'arabic';
    persistState();
    syncScreenUI();
  },
  'reset-save'() {
    const fresh = clearSaveData();
    state.bestScore = fresh.bestScore;
    state.endlessBestWave = fresh.endlessBestWave;
    state.endlessUnlocked = fresh.endlessUnlocked;
    state.achievements = new Set(fresh.achievements);
    state.settings = {
      muted: fresh.muted,
      reducedMotion: fresh.reducedMotion,
      digitsMode: fresh.digitsMode,
    };
    audio.setMuted(state.settings.muted);
    syncReducedMotionClass();
    narrator.sayText(state, STRINGS.SETTINGS.resetConfirm, 3.5);
    syncScreenUI();
  },
};

window.addEventListener('keydown', (event) => {
  if (event.code === 'Escape') {
    if (state.screen === 'paused') {
      resumeGame();
    } else if (state.screen === 'howto' || state.screen === 'settings') {
      screenHandlers['back-menu']();
    }
  } else if (event.code === 'Enter' && state.screen === 'start') {
    if (document.activeElement === document.body) {
      startStoryRun();
    }
  }
});

chromeMuteBtn.addEventListener('click', () => {
  audio.unlock();
  state.settings.muted = !state.settings.muted;
  audio.setMuted(state.settings.muted);
  persistState();
  syncBrowserChrome();
  if (state.screen === 'settings') {
    syncScreenUI();
  }
});

chromePauseBtn.addEventListener('click', () => {
  if (state.screen === 'playing') {
    pauseGame('user');
  } else if (state.screen === 'paused') {
    resumeGame();
  }
});

// Fourth-wall visibility handler (pauses safely on tab switch)
createVisibilityController({
  onHideDuringPlay() {
    if (state.screen === 'playing' && !state.meta.isFakeFrozen) {
      state.meta.tabSwitchCount += 1;
      pauseGame('tab');
      titleController.forceHiddenTitle(state);
    }
  },
  onReturnToTab() {
    if (state.screen === 'paused' && state.pauseReason === 'tab') {
      narrator.sayReturnFromTab(state);
      grantAchievement({ type: 'tab_return' });
      titleController.update(state, { force: true });
      hud.render(state);
    }
  },
});

// Debounced window resize taunt + responsive canvas resize
let resizeDebounceId = null;
window.addEventListener('resize', () => {
  resizeCanvas();
  updateTouchVisibility();
  renderFrame(1);

  if (state.screen === 'playing') {
    clearTimeout(resizeDebounceId);
    resizeDebounceId = setTimeout(() => {
      state.meta.resizeCount += 1;
      narrator.sayResizeTaunt(state);
      grantAchievement({ type: 'resize' });
    }, CONFIG.META.resizeDebounceMs);
  }
});

function handlePlayerHit(srcX, srcY) {
  const damaged = damagePlayer(state, srcX, srcY, {
    onDamage(newHp) {
      audio.playHit();
      safeVibrate([40, 25, 40]);
      faviconController.update(newHp, { forceOnDamage: true });
      titleController.update(state);

      if (newHp === 1) {
        narrator.say(state, 'nearDeath');
      } else if (newHp > 1) {
        narrator.say(state, 'hit');
      }
    },
  });

  if (damaged && state.player.hp <= 0) {
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
    }
    if (state.mode === 'endless' && state.endlessWave > state.endlessBestWave) {
      state.endlessBestWave = state.endlessWave;
    }
    persistState();
    state.screen = 'gameover';
    input.setPlaying(false);
    loop.stop();
    syncScreenUI();
  }
}

function updateLevel3FloorTiles(dt) {
  if (state.floorTiles.length === 0) {
    return;
  }
  const cfg = CONFIG.LEVEL_MECHANICS;
  const p = state.player;
  const playerCircle = { x: p.x, y: p.y, radius: CONFIG.PLAYER.radius - 4 };

  for (const tile of state.floorTiles) {
    tile.timer -= dt;
    if (tile.phase === 'solid' && tile.timer <= 0) {
      tile.phase = 'telegraph';
      tile.timer = cfg.level3VanishTelegraphSec;
    } else if (tile.phase === 'telegraph' && tile.timer <= 0) {
      tile.phase = 'vanished';
      tile.timer = cfg.level3VanishDurationSec;
    } else if (tile.phase === 'vanished') {
      if (circleIntersectsRect(playerCircle, tile) && p.dashTimer <= 0) {
        handlePlayerHit(tile.x + tile.width / 2, tile.y + tile.height / 2);
      }
      if (tile.timer <= 0) {
        tile.phase = 'solid';
        tile.timer = cfg.level3CycleSec + Math.random() * 1.6;
      }
    }
  }
}

function updateLevel4BrokenTable(dt) {
  if (state.brokenTableRows.length === 0) {
    return;
  }
  const cfg = CONFIG.LEVEL_MECHANICS;
  const p = state.player;
  const playerCircle = { x: p.x, y: p.y, radius: CONFIG.PLAYER.radius };

  for (const row of state.brokenTableRows) {
    row.timer -= dt;
    if (row.phase === 'idle' && row.timer <= 0) {
      row.phase = 'telegraph';
      row.timer = cfg.level4ShiftTelegraphSec;
      audio.playTelegraph();
    } else if (row.phase === 'telegraph' && row.timer <= 0) {
      row.phase = 'shifting';
      row.timer = 1.4;
    } else if (row.phase === 'shifting') {
      const targetX = row.dir > 0 ? row.baseX + row.shiftOffset : row.baseX;
      row.x += (targetX - row.x) * Math.min(1, dt * 6);
      if (circleIntersectsRect(playerCircle, row)) {
        handlePlayerHit(row.x + row.width / 2, row.y + row.height / 2);
      }
      if (row.timer <= 0) {
        row.dir *= -1;
        row.phase = 'idle';
        row.timer = cfg.level4ShiftCooldownSec;
      }
    }
  }
}

function updateSimulation(dt) {
  if (input.consumePause()) {
    if (state.screen === 'playing') {
      pauseGame('user');
      return;
    }
  }

  if (state.screen !== 'playing' || state.paused) {
    return;
  }

  // Fake freeze halts gameplay/rendering cleanly for 2s without blocking main thread
  if (state.meta.isFakeFrozen) {
    return;
  }

  state.levelTime += dt;
  state.totalPlayTime += dt;

  fakeFreeze.maybeTrigger(state);

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return;
  }

  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - dt);
  }
  if (state.flashAlpha > 0) {
    state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.4);
  }

  updatePlayer(state, input, dt, {
    onDash() {
      audio.playDash();
      safeVibrate(18);
      grantAchievement({ type: 'dash' });
      if (Math.random() < 0.28) {
        narrator.say(state, 'dash');
      }
    },
  });

  updateLevel3FloorTiles(dt);
  updateLevel4BrokenTable(dt);

  const enemyHooks = {
    onTelegraph: () => audio.playTelegraph(),
    onHitPlayer: (sx, sy) => handlePlayerHit(sx, sy),
  };

  for (const enemy of state.enemies) {
    if (enemy.kind === 'cookie') updateCookieEnemy(enemy, state, dt, enemyHooks);
    else if (enemy.kind === 'captcha') updateCaptchaEnemy(enemy, state, dt, enemyHooks);
    else if (enemy.kind === 'popups') updatePopupsEnemy(enemy, state, dt, enemyHooks);
    else if (enemy.kind === 'loadingbar') updateLoadingBarEnemy(enemy, state, dt, enemyHooks);
    else if (enemy.kind === 'notresponding') updateNotRespondingEnemy(enemy, state, dt, enemyHooks);
    else if (enemy.kind === 'admin') updateAdminEnemy(enemy, state, dt, enemyHooks);

    if (state.screen !== 'playing') {
      return;
    }
  }

  const pickupResult = updatePickupsAndExit(state, dt, {
    onLinkCollected() {
      audio.playPickup();
      grantAchievement({ type: 'link_collected' });
      if (Math.random() < 0.45) {
        narrator.say(state, 'linkCollected');
      }
    },
    onExitOpen() {
      audio.playExitOpen();
      narrator.say(state, 'exitOpen');
    },
  });

  if (pickupResult.reachedExit) {
    audio.playLevelClear();
    const bonus = calculateLevelClearBonus(
      state.tookDamageThisLevel,
      state.mode === 'endless' ? state.endlessWave : state.levelNumber
    );
    state.score += bonus;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
    }

    if (state.mode === 'endless') {
      const nextWave = state.endlessWave + 1;
      if (nextWave > state.endlessBestWave) {
        state.endlessBestWave = nextWave;
      }
      grantAchievement({ type: 'endless_wave', wave: nextWave });
      persistState();
      loadLevelIntoState(state, 'endless', nextWave);
      narrator.say(state, 'endlessWave');
      syncScreenUI();
      return;
    }

    grantAchievement({
      type: 'level_clear',
      tookDamage: state.tookDamageThisLevel,
      levelNumber: state.levelNumber,
    });
    persistState();

    if (state.levelNumber >= 5) {
      triggerEnding();
    } else {
      state.screen = 'levelclear';
      input.setPlaying(false);
      loop.stop();
      syncScreenUI();
    }
    return;
  }

  // Update particles
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) {
      state.particles.splice(i, 1);
    }
  }

  narrator.update(state, dt);
  titleController.update(state);
  faviconController.update(state.player.hp);
  hud.render(state);
}

function renderFrame(alpha) {
  if (state.meta.isFakeFrozen) {
    return;
  }

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  const scaleX = w / CONFIG.ARENA.width;
  const scaleY = h / CONFIG.ARENA.height;
  ctx.scale(scaleX, scaleY);

  // Camera shake (disabled under reduced motion)
  if (!state.settings.reducedMotion && state.shakeTime > 0) {
    const mag = state.shakeIntensity * (state.shakeTime / 0.24);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }

  // Subtle playable arena boundary frame
  ctx.strokeStyle = state.levelTheme === 5 ? 'rgba(96, 165, 250, 0.35)' : 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(
    CONFIG.ARENA.padding,
    CONFIG.ARENA.padding,
    CONFIG.ARENA.width - CONFIG.ARENA.padding * 2,
    CONFIG.ARENA.height - CONFIG.ARENA.padding * 2
  );

  // Level 3 vanishing 404 floor tiles
  for (const tile of state.floorTiles) {
    if (tile.phase === 'telegraph') {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.fillRect(tile.x, tile.y, tile.width, tile.height);
      ctx.strokeStyle = '#d97706';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeRect(tile.x, tile.y, tile.width, tile.height);
      ctx.setLineDash([]);
    } else if (tile.phase === 'vanished') {
      ctx.fillStyle = '#020617';
      ctx.fillRect(tile.x, tile.y, tile.width, tile.height);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(tile.x, tile.y, tile.width, tile.height);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 14px Courier New, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmt(404, state.settings.digitsMode), tile.x + tile.width / 2, tile.y + tile.height / 2);
    }
  }

  // Level 4 broken HTML table rows
  for (const row of state.brokenTableRows) {
    ctx.save();
    if (row.phase === 'telegraph') {
      ctx.strokeStyle = '#d97706';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeRect(row.x, row.y, row.width, row.height);
      ctx.setLineDash([]);
    }
    ctx.fillStyle = row.phase === 'shifting' ? '#b91c1c' : '#64748b';
    ctx.fillRect(row.x, row.y, row.width, row.height);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(row.x, row.y, row.width, row.height);
    ctx.restore();
  }

  renderPickupsAndExit(ctx, state);

  for (const enemy of state.enemies) {
    if (enemy.kind === 'cookie') renderCookieEnemy(ctx, enemy);
    else if (enemy.kind === 'captcha') renderCaptchaEnemy(ctx, enemy);
    else if (enemy.kind === 'popups') renderPopupsEnemy(ctx, enemy);
    else if (enemy.kind === 'loadingbar') renderLoadingBarEnemy(ctx, enemy);
    else if (enemy.kind === 'notresponding') renderNotRespondingEnemy(ctx, enemy);
    else if (enemy.kind === 'admin') renderAdminEnemy(ctx, enemy);
  }

  renderPlayer(ctx, state, alpha);

  for (const pt of state.particles) {
    const ratio = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = ratio;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  if (!state.settings.reducedMotion && state.flashAlpha > 0) {
    ctx.fillStyle = `rgba(220, 38, 38, ${state.flashAlpha.toFixed(2)})`;
    ctx.fillRect(0, 0, CONFIG.ARENA.width, CONFIG.ARENA.height);
  }

  ctx.restore();
}

// Initial boot setup
loadLevelIntoState(state, 'story', 1);
resizeCanvas();
syncScreenUI();
renderFrame(1);
