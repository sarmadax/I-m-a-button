import { fmt, STRINGS } from '../strings.ar.js';

/**
 * Generates real DOM/CSS fake webpage backdrops behind the Canvas playfield.
 */
export function renderDomBackdrop(container, theme, digitsMode) {
  const lvl = STRINGS.LEVELS[theme] || STRINGS.LEVELS[1];
  container.className = `dom-backdrop theme-level-${theme}`;

  if (theme === 1) {
    container.innerHTML = `
      <div class="fake-form-sheet">
        <h2 class="fake-form-title">${lvl.bgTitle}</h2>
        <div class="fake-form-grid">
          ${lvl.bgFields
            .map(
              (label) => `
            <div>
              <span class="fake-field-label">${label}</span>
              <div class="fake-input-box"></div>
            </div>
          `
            )
            .join('')}
        </div>
        <div class="fake-submit-ghost">${lvl.bgSubmit}</div>
      </div>
    `;
  } else if (theme === 2) {
    container.innerHTML = `
      <div class="fake-shop-header">
        <strong>${lvl.bgTitle}</strong>
        <span>${fmt('99', digitsMode)}%</span>
      </div>
      <div class="fake-shop-cards">
        ${lvl.bgCards
          .map(
            (item) => `
          <div class="fake-shop-card">
            <div class="fake-shop-thumb"></div>
            <span class="fake-shop-badge">${lvl.bgBadge}</span>
            <div>${item}</div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  } else if (theme === 3) {
    container.innerHTML = `
      <div class="fake-404-wrap">
        <div class="fake-404-code">${fmt(404, digitsMode)}</div>
        <h3>${lvl.bgTitle}</h3>
        <p>${lvl.bgSub}</p>
      </div>
    `;
  } else if (theme === 4) {
    container.innerHTML = `
      <div class="fake-admin-shell">
        <div class="fake-admin-sidebar">
          <div class="fake-admin-nav-line"></div>
          <div class="fake-admin-nav-line"></div>
          <div class="fake-admin-nav-line"></div>
          <div class="fake-admin-nav-line"></div>
        </div>
        <div>
          <h3>${lvl.bgTitle}</h3>
          <table class="fake-admin-table">
            <thead>
              <tr>${lvl.bgHeaders.map((h) => `<th>${h}</th>`).join('')}</tr>
            </thead>
            <tbody>
              <tr><td>#${fmt(101, digitsMode)}</td><td>button.primary</td><td>active</td><td>[×]</td></tr>
              <tr><td>#${fmt(102, digitsMode)}</td><td>cookie.banner</td><td>armed</td><td>[!]</td></tr>
              <tr><td>#${fmt(103, digitsMode)}</td><td>table.row</td><td>broken</td><td>[~]</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (theme === 5) {
    container.innerHTML = `
      <div class="fake-console-lines">
        <div>${lvl.bgTitle}</div>
        <div class="fake-console-warn">! Warning: rogue &lt;button&gt; escaped container bounds</div>
        <div class="fake-console-err">Uncaught TypeError: cannot delete sentient DOM node</div>
        <div>&gt; adminCursor.track(player)</div>
      </div>
    `;
  } else {
    container.innerHTML = `<div class="fake-endless-grid"></div>`;
  }
}

/**
 * Renders interactive modal screens (start, howto, settings, paused, levelclear, gameover).
 */
export function renderModalScreen(overlayEl, state, handlers) {
  const digits = state.settings.digitsMode;

  if (state.screen === 'playing' || state.screen === 'ending') {
    overlayEl.style.display = 'none';
    overlayEl.innerHTML = '';
    return;
  }

  overlayEl.style.display = 'flex';
  overlayEl.className = `screen-overlay ${state.screen === 'start' ? 'is-start' : ''}`;

  if (state.screen === 'start') {
    const endlessDisabled = !state.endlessUnlocked;
    overlayEl.innerHTML = `
      <div class="screen-card" role="dialog" aria-labelledby="game-title-heading">
        <div class="title-lockup">
          <svg class="title-svg" viewBox="0 0 320 96" aria-hidden="true">
            <rect x="14" y="16" width="292" height="68" rx="14" fill="#0f172a"/>
            <rect x="14" y="10" width="292" height="66" rx="14" fill="#2563eb" stroke="#93c5fd" stroke-width="3"/>
            <text x="160" y="51" text-anchor="middle" fill="#ffffff" font-family="Tajawal, Tahoma, sans-serif" font-size="34" font-weight="700">${STRINGS.APP_TITLE}</text>
          </svg>
          <h1 id="game-title-heading" class="screen-heading">${STRINGS.APP_TITLE}</h1>
          <p class="screen-subtitle">${STRINGS.APP_SUBTITLE}</p>
        </div>

        <div class="meta-line tabular-nums">
          <span>${STRINGS.MENU.bestScoreLabel}: ${fmt(state.bestScore, digits)}</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span>${STRINGS.MENU.achievementsCountLabel}: ${fmt(state.achievements.size, digits)}/${fmt(8, digits)}</span>
          ${
            state.endlessBestWave > 0
              ? `<span class="meta-sep" aria-hidden="true">·</span><span>${STRINGS.MENU.bestWaveLabel}: ${fmt(state.endlessBestWave, digits)}</span>`
              : ''
          }
        </div>

        <div class="btn-stack">
          <button type="button" class="web-btn web-btn-primary" data-action="start-story">
            ${STRINGS.MENU.startGame}
          </button>
          <button type="button" class="web-btn web-btn-secondary" data-action="start-endless" ${endlessDisabled ? 'disabled' : ''}>
            ${endlessDisabled ? STRINGS.MENU.endlessLocked : STRINGS.MENU.continueEndless}
          </button>
          <div class="btn-row">
            <button type="button" class="web-btn web-btn-secondary" data-action="open-howto">
              ${STRINGS.MENU.howToPlay}
            </button>
            <button type="button" class="web-btn web-btn-secondary" data-action="open-settings">
              ${STRINGS.MENU.settings}
            </button>
          </div>
        </div>

        <div class="control-hint-bar">${STRINGS.CONTROL_HINT}</div>
      </div>
    `;
  } else if (state.screen === 'howto') {
    overlayEl.innerHTML = `
      <div class="screen-card" role="dialog" aria-labelledby="howto-heading">
        <h2 id="howto-heading" class="screen-heading">${STRINGS.HOW_TO.title}</h2>
        <div class="guide-list">
          ${STRINGS.HOW_TO.items
            .map(
              (item) => `
            <div class="guide-item">
              <h3 class="guide-item-title">${item.heading}</h3>
              <p class="guide-item-body">${item.body}</p>
            </div>
          `
            )
            .join('')}
        </div>
        <div class="btn-stack">
          <button type="button" class="web-btn web-btn-primary" data-action="back-menu">
            ${STRINGS.MENU.back}
          </button>
        </div>
      </div>
    `;
  } else if (state.screen === 'settings') {
    overlayEl.innerHTML = `
      <div class="screen-card" role="dialog" aria-labelledby="settings-heading">
        <h2 id="settings-heading" class="screen-heading">${STRINGS.SETTINGS.title}</h2>
        <div class="guide-list">
          <div class="setting-row">
            <span class="setting-label">${STRINGS.SETTINGS.muteLabel}</span>
            <button type="button" class="setting-toggle ${state.settings.muted ? 'is-on' : ''}" data-action="toggle-mute">
              ${state.settings.muted ? STRINGS.SETTINGS.muteOn : STRINGS.SETTINGS.muteOff}
            </button>
          </div>
          <div class="setting-row">
            <span class="setting-label">${STRINGS.SETTINGS.reducedMotionLabel}</span>
            <button type="button" class="setting-toggle ${state.settings.reducedMotion ? 'is-on' : ''}" data-action="toggle-motion">
              ${state.settings.reducedMotion ? STRINGS.SETTINGS.reducedMotionOn : STRINGS.SETTINGS.reducedMotionOff}
            </button>
          </div>
          <div class="setting-row">
            <span class="setting-label">${STRINGS.SETTINGS.digitsLabel}</span>
            <button type="button" class="setting-toggle is-on" data-action="toggle-digits">
              ${state.settings.digitsMode === 'arabic' ? STRINGS.SETTINGS.digitsArabic : STRINGS.SETTINGS.digitsWestern}
            </button>
          </div>
        </div>
        <div class="btn-stack">
          <button type="button" class="web-btn web-btn-danger" data-action="reset-save">
            ${STRINGS.SETTINGS.resetProgress}
          </button>
          <button type="button" class="web-btn web-btn-primary" data-action="back-menu">
            ${STRINGS.MENU.back}
          </button>
        </div>
      </div>
    `;
  } else if (state.screen === 'paused') {
    overlayEl.innerHTML = `
      <div class="screen-card" role="dialog" aria-labelledby="pause-heading">
        <h2 id="pause-heading" class="screen-heading">${STRINGS.MENU.pauseTitle}</h2>
        <p class="screen-subtitle">${STRINGS.MENU.pauseSubtitle}</p>
        <div class="meta-line tabular-nums">
          <span>${STRINGS.HUD.score}: ${fmt(state.score, digits)}</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span>${STRINGS.HUD.health}: ${fmt(state.player.hp, digits)}/${fmt(state.player.maxHp, digits)}</span>
        </div>
        <div class="btn-stack">
          <button type="button" class="web-btn web-btn-primary" data-action="resume">
            ${STRINGS.MENU.resume}
          </button>
          <button type="button" class="web-btn web-btn-secondary" data-action="restart-level">
            ${STRINGS.MENU.restartLevel}
          </button>
          <button type="button" class="web-btn web-btn-secondary" data-action="go-menu">
            ${STRINGS.MENU.mainMenu}
          </button>
        </div>
      </div>
    `;
  } else if (state.screen === 'levelclear') {
    const levelInfo = STRINGS.LEVELS[state.levelNumber] || STRINGS.LEVELS[1];
    overlayEl.innerHTML = `
      <div class="screen-card" role="dialog" aria-labelledby="clear-heading">
        <h2 id="clear-heading" class="screen-heading">${STRINGS.MENU.levelClearTitle}</h2>
        <p class="screen-subtitle">${levelInfo.name}</p>
        <div class="meta-line tabular-nums">
          <span>${STRINGS.MENU.currentScoreLabel}: ${fmt(state.score, digits)}</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span>${STRINGS.HUD.health}: ${fmt(state.player.hp, digits)}/${fmt(state.player.maxHp, digits)}</span>
        </div>
        <div class="btn-stack">
          <button type="button" class="web-btn web-btn-primary" data-action="next-level">
            ${STRINGS.MENU.nextLevel}
          </button>
        </div>
      </div>
    `;
  } else if (state.screen === 'gameover') {
    overlayEl.innerHTML = `
      <div class="screen-card" role="dialog" aria-labelledby="gameover-heading">
        <h2 id="gameover-heading" class="screen-heading">${STRINGS.MENU.gameOverTitle}</h2>
        <p class="screen-subtitle">${STRINGS.MENU.gameOverSubtitle}</p>
        <div class="meta-line tabular-nums">
          <span>${STRINGS.MENU.currentScoreLabel}: ${fmt(state.score, digits)}</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span>${STRINGS.MENU.bestScoreLabel}: ${fmt(state.bestScore, digits)}</span>
          ${
            state.mode === 'endless'
              ? `<span class="meta-sep" aria-hidden="true">·</span><span>${STRINGS.MENU.waveLabel}: ${fmt(state.endlessWave, digits)}</span>`
              : ''
          }
        </div>
        <div class="btn-stack">
          <button type="button" class="web-btn web-btn-primary" data-action="restart-run">
            ${STRINGS.MENU.restartGame}
          </button>
          <button type="button" class="web-btn web-btn-secondary" data-action="go-menu">
            ${STRINGS.MENU.mainMenu}
          </button>
        </div>
      </div>
    `;
  }

  overlayEl.onclick = (event) => {
    const btn = event.target.closest('[data-action]');
    if (!btn || btn.disabled) {
      return;
    }
    const action = btn.getAttribute('data-action');
    handlers[action]?.();
  };

  // Move keyboard focus to primary action button for accessibility
  const firstBtn = overlayEl.querySelector('button:not(:disabled)');
  if (firstBtn) {
    firstBtn.focus();
  }
}

/**
 * Runs the GDD Section 7 Ending Twist sequence:
 * white clean page -> fake browser bar -> giant mouse pointer clicks the button -> black screen "تم الإرسال".
 */
export function mountEndingSequence({ state, audio, onReplay, onEndless, onMenu }) {
  const stage = document.createElement('div');
  stage.className = 'ending-stage';
  stage.innerHTML = `
    <div class="ending-browser-bar">
      <div class="browser-dots" aria-hidden="true">
        <span class="browser-dot dot-close"></span>
        <span class="browser-dot dot-min"></span>
        <span class="browser-dot dot-max"></span>
      </div>
      <div class="ending-url">${STRINGS.ENDING.browserUrl}</div>
      <strong>${STRINGS.ENDING.browserTitle}</strong>
    </div>
    <div class="ending-page-body">
      <h1 class="screen-heading">${STRINGS.ENDING.pageHeading}</h1>
      <p class="screen-subtitle">${STRINGS.ENDING.pageSub}</p>
      <p class="screen-subtitle" id="ending-hint">${STRINGS.ENDING.pointerHint}</p>
      <button type="button" class="ending-target-btn" id="ending-btn">${STRINGS.ENDING.buttonText}</button>
      <svg class="giant-cursor" id="giant-cursor" viewBox="0 0 64 64" aria-hidden="true" style="transform: translate3d(260px, -220px, 0);">
        <path d="M12 8 L48 34 L30 37 L38 55 L29 58 L21 40 L10 50 Z" fill="#0f172a" stroke="#ffffff" stroke-width="3"/>
      </svg>
    </div>
  `;

  document.body.appendChild(stage);

  const cursorEl = stage.querySelector('#giant-cursor');
  const targetBtn = stage.querySelector('#ending-btn');
  const timers = [];

  // Step 1: Giant pointer glides straight onto the button
  timers.push(
    setTimeout(() => {
      cursorEl.style.transform = 'translate3d(-12px, 52px, 0)';
    }, 350)
  );

  // Step 2: Pointer clicks the button
  timers.push(
    setTimeout(() => {
      targetBtn.classList.add('is-pressed');
      audio.playEndingClick();
    }, 1750)
  );

  // Step 3: Black screen with "تم الإرسال"
  timers.push(
    setTimeout(() => {
      const blackout = document.createElement('div');
      blackout.className = 'ending-blackout';
      const digits = state.settings.digitsMode;
      blackout.innerHTML = `
        <h2 class="ending-final-title">${STRINGS.ENDING.finalText}</h2>
        <p class="ending-final-sub">${STRINGS.ENDING.finalSub}</p>
        <div class="meta-line tabular-nums" style="color:#cbd5e1;">
          <span>${STRINGS.MENU.currentScoreLabel}: ${fmt(state.score, digits)}</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <span>${STRINGS.MENU.bestScoreLabel}: ${fmt(state.bestScore, digits)}</span>
        </div>
        <div class="btn-row" style="max-width:460px;width:100%;">
          <button type="button" class="web-btn web-btn-primary" data-end="endless">${STRINGS.ENDING.endlessButton}</button>
          <button type="button" class="web-btn web-btn-secondary" data-end="replay">${STRINGS.ENDING.replayButton}</button>
          <button type="button" class="web-btn web-btn-secondary" data-end="menu">${STRINGS.ENDING.menuButton}</button>
        </div>
      `;
      stage.appendChild(blackout);
      window.requestAnimationFrame(() => {
        blackout.classList.add('is-shown');
      });

      blackout.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-end]');
        if (!btn) return;
        const choice = btn.getAttribute('data-end');
        cleanup();
        if (choice === 'endless') onEndless();
        else if (choice === 'replay') onReplay();
        else onMenu();
      });
    }, 2400)
  );

  function cleanup() {
    for (const id of timers) {
      clearTimeout(id);
    }
    if (stage.parentNode) {
      stage.parentNode.removeChild(stage);
    }
  }

  return { cleanup };
}
