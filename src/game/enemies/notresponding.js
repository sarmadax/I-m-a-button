import { CONFIG } from '../../config.js';
import { STRINGS } from '../../strings.ar.js';
import { circleIntersectsCircle, circleIntersectsRect, clampToArena } from '../collision.js';

/**
 * Not-Responding Window Enemy: drifts lazily toward the player and periodically
 * emits a gray freeze/slow pulse after a clear warning ring.
 */
export function createNotRespondingEnemy({ x, y }) {
  const cfg = CONFIG.ENEMIES.notresponding;
  return {
    kind: 'notresponding',
    x,
    y,
    width: cfg.width,
    height: cfg.height,
    phase: 'drift', // 'drift' | 'telegraph' | 'pulse'
    timer: 2.0,
  };
}

export function updateNotRespondingEnemy(enemy, state, dt, hooks) {
  const cfg = CONFIG.ENEMIES.notresponding;
  const p = state.player;
  const cx = enemy.x + enemy.width / 2;
  const cy = enemy.y + enemy.height / 2;
  const dx = p.x - cx;
  const dy = p.y - cy;
  const dist = Math.hypot(dx, dy) || 1;

  // Drift slowly toward player
  if (enemy.phase === 'drift') {
    enemy.x += (dx / dist) * cfg.speed * dt;
    enemy.y += (dy / dist) * cfg.speed * dt;
    const clamped = clampToArena(
      enemy.x + enemy.width / 2,
      enemy.y + enemy.height / 2,
      Math.max(enemy.width, enemy.height) / 2,
      CONFIG.ARENA
    );
    enemy.x = clamped.x - enemy.width / 2;
    enemy.y = clamped.y - enemy.height / 2;
  }

  const playerCircle = { x: p.x, y: p.y, radius: CONFIG.PLAYER.radius };
  if (circleIntersectsRect(playerCircle, enemy)) {
    hooks.onHitPlayer?.(cx, cy);
  }

  enemy.timer -= dt;
  if (enemy.phase === 'drift' && enemy.timer <= 0) {
    enemy.phase = 'telegraph';
    enemy.timer = cfg.telegraphSec;
    hooks.onTelegraph?.();
  } else if (enemy.phase === 'telegraph' && enemy.timer <= 0) {
    enemy.phase = 'pulse';
    enemy.timer = cfg.pulseActiveSec;
  } else if (enemy.phase === 'pulse') {
    if (
      circleIntersectsCircle(playerCircle, {
        x: cx,
        y: cy,
        radius: cfg.auraRadius,
      })
    ) {
      p.slowFactor = Math.min(p.slowFactor || 1, cfg.slowFactor);
    }
    if (enemy.timer <= 0) {
      enemy.phase = 'drift';
      enemy.timer = cfg.cooldownSec;
    }
  }
}

export function renderNotRespondingEnemy(ctx, enemy) {
  const cfg = CONFIG.ENEMIES.notresponding;
  const cx = enemy.x + enemy.width / 2;
  const cy = enemy.y + enemy.height / 2;

  ctx.save();
  if (enemy.phase === 'telegraph') {
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(cx, cy, cfg.auraRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (enemy.phase === 'pulse') {
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, cfg.auraRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Grayed-out frozen window box
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(enemy.x, enemy.y, enemy.width, enemy.height);

  ctx.fillStyle = '#64748b';
  ctx.fillRect(enemy.x, enemy.y, enemy.width, 24);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Tajawal, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(STRINGS.ENEMY_LABELS.notresponding, cx, enemy.y + 12);

  // Hourglass / spinner icon in center
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy + 10, 14, 0, Math.PI * 1.5);
  ctx.stroke();

  ctx.restore();
}
