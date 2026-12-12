import { CONFIG } from '../../config.js';
import { STRINGS } from '../../strings.ar.js';
import { circleIntersectsRect } from '../collision.js';

/**
 * Pop-up Ad Spawner: periodically telegraphs spam pop-up windows on screen
 * before snapping open and lingering as dangerous obstacle cards.
 */
export function createPopupsEnemy() {
  return {
    kind: 'popups',
    spawnTimer: 1.3,
    windows: [],
  };
}

export function updatePopupsEnemy(enemy, state, dt, hooks) {
  const cfg = CONFIG.ENEMIES.popups;
  const p = state.player;
  const playerCircle = { x: p.x, y: p.y, radius: CONFIG.PLAYER.radius };

  enemy.spawnTimer -= dt;
  if (enemy.spawnTimer <= 0 && enemy.windows.length < 3) {
    enemy.spawnTimer = cfg.spawnIntervalSec;
    const margin = CONFIG.ARENA.padding + 30;
    const maxX = CONFIG.ARENA.width - margin - cfg.width;
    const maxY = CONFIG.ARENA.height - margin - cfg.height;
    // Bias spawn near player's quadrant while leaving reaction space
    const wx = Math.max(margin, Math.min(maxX, p.x - cfg.width / 2 + (Math.random() - 0.5) * 240));
    const wy = Math.max(margin, Math.min(maxY, p.y - cfg.height / 2 + (Math.random() - 0.5) * 200));

    const titles = STRINGS.ENEMY_LABELS.popupTitles;
    enemy.windows.push({
      x: wx,
      y: wy,
      width: cfg.width,
      height: cfg.height,
      phase: 'telegraph',
      timer: cfg.telegraphSec,
      title: titles[Math.floor(Math.random() * titles.length)],
    });
    hooks.onTelegraph?.();
  }

  for (let i = enemy.windows.length - 1; i >= 0; i -= 1) {
    const win = enemy.windows[i];
    win.timer -= dt;

    if (win.phase === 'telegraph' && win.timer <= 0) {
      win.phase = 'active';
      win.timer = cfg.activeSec;
    } else if (win.phase === 'active') {
      if (circleIntersectsRect(playerCircle, win)) {
        hooks.onHitPlayer?.(win.x + win.width / 2, win.y + win.height / 2);
      }
      if (win.timer <= 0) {
        enemy.windows.splice(i, 1);
      }
    }
  }
}

export function renderPopupsEnemy(ctx, enemy) {
  const cfg = CONFIG.ENEMIES.popups;

  for (const win of enemy.windows) {
    ctx.save();
    if (win.phase === 'telegraph') {
      const progress = 1 - Math.max(0, win.timer / cfg.telegraphSec);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
      ctx.fillRect(win.x, win.y, win.width, win.height);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(win.x, win.y, win.width, win.height);
      ctx.setLineDash([]);

      // Shrinking warning bar at top
      ctx.fillStyle = '#d97706';
      ctx.fillRect(win.x, win.y, win.width * progress, 6);
    } else {
      // Real fake popup window card
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(win.x, win.y, win.width, win.height);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(win.x, win.y, win.width, win.height);

      // Red header bar
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(win.x, win.y, win.width, 28);

      // Fake close button [X]
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(win.x + 4, win.y + 4, 20, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(STRINGS.ENEMY_LABELS.popupClose, win.x + 14, win.y + 15);

      // Headline
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px Tajawal, Tahoma, sans-serif';
      ctx.fillText(win.title, win.x + win.width / 2, win.y + 62);

      // Fake CTA pill inside popup
      ctx.fillStyle = '#facc15';
      ctx.fillRect(win.x + 34, win.y + 80, win.width - 68, 22);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px Tajawal, Tahoma, sans-serif';
      ctx.fillText('!', win.x + win.width / 2, win.y + 92);
    }
    ctx.restore();
  }
}
