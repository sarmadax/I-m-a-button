import { CONFIG } from '../../config.js';
import { STRINGS } from '../../strings.ar.js';
import { circleIntersectsRect } from '../collision.js';

/**
 * Loading Bar Enemy: stalls at 99% on an edge to telegraph its lane,
 * then rockets horizontally across the arena.
 */
export function createLoadingBarEnemy({ y, fromLeft = true }) {
  const cfg = CONFIG.ENEMIES.loadingbar;
  return {
    kind: 'loadingbar',
    x: fromLeft ? CONFIG.ARENA.padding : CONFIG.ARENA.width - CONFIG.ARENA.padding - cfg.width,
    y,
    width: cfg.width,
    height: cfg.height,
    fromLeft,
    phase: 'telegraph', // 'telegraph' | 'charge' | 'cooldown'
    timer: cfg.telegraphSec,
    fillPct: 0.2,
  };
}

export function updateLoadingBarEnemy(enemy, state, dt, hooks) {
  const cfg = CONFIG.ENEMIES.loadingbar;
  const p = state.player;
  const playerCircle = { x: p.x, y: p.y, radius: CONFIG.PLAYER.radius };

  if (enemy.phase === 'telegraph') {
    enemy.timer -= dt;
    enemy.fillPct = Math.min(0.99, 1 - enemy.timer / cfg.telegraphSec);
    if (enemy.timer <= 0) {
      enemy.phase = 'charge';
      enemy.fillPct = 0.99;
    }
  } else if (enemy.phase === 'charge') {
    const dir = enemy.fromLeft ? 1 : -1;
    enemy.x += dir * cfg.dashSpeed * dt;

    if (circleIntersectsRect(playerCircle, enemy)) {
      hooks.onHitPlayer?.(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
    }

    const exitedRight = enemy.fromLeft && enemy.x > CONFIG.ARENA.width + 20;
    const exitedLeft = !enemy.fromLeft && enemy.x + enemy.width < -20;
    if (exitedRight || exitedLeft) {
      enemy.phase = 'cooldown';
      enemy.timer = cfg.cooldownSec;
    }
  } else if (enemy.phase === 'cooldown') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) {
      enemy.fromLeft = !enemy.fromLeft;
      enemy.y = Math.max(
        CONFIG.ARENA.padding + 24,
        Math.min(
          CONFIG.ARENA.height - CONFIG.ARENA.padding - cfg.height - 24,
          p.y - cfg.height / 2 + (Math.random() - 0.5) * 90
        )
      );
      enemy.x = enemy.fromLeft
        ? CONFIG.ARENA.padding
        : CONFIG.ARENA.width - CONFIG.ARENA.padding - cfg.width;
      enemy.phase = 'telegraph';
      enemy.timer = cfg.telegraphSec;
      enemy.fillPct = 0.1;
      hooks.onTelegraph?.();
    }
  }
}

export function renderLoadingBarEnemy(ctx, enemy) {
  if (enemy.phase === 'cooldown') {
    return;
  }

  ctx.save();
  // Telegraph lane guide line across screen
  if (enemy.phase === 'telegraph') {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
    ctx.fillRect(
      CONFIG.ARENA.padding,
      enemy.y,
      CONFIG.ARENA.width - CONFIG.ARENA.padding * 2,
      enemy.height
    );
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      CONFIG.ARENA.padding,
      enemy.y,
      CONFIG.ARENA.width - CONFIG.ARENA.padding * 2,
      enemy.height
    );
    ctx.setLineDash([]);
  }

  // Bar track
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(enemy.x, enemy.y, enemy.width, enemy.height);

  // Progress fill stuck at 99%
  ctx.fillStyle = enemy.phase === 'charge' ? '#ef4444' : '#f59e0b';
  ctx.fillRect(enemy.x + 3, enemy.y + 3, (enemy.width - 6) * enemy.fillPct, enemy.height - 6);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Tajawal, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(STRINGS.ENEMY_LABELS.loadingbar, enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);

  ctx.restore();
}
