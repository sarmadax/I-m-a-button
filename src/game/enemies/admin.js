import { CONFIG } from '../../config.js';
import { STRINGS } from '../../strings.ar.js';
import { circleIntersectsCircle, clampToArena } from '../collision.js';

/**
 * The Admin Boss ("المشرف"): an aggressive system cursor/moderator in Level 5
 * that pursues the button and drops telegraphed "Delete!" click-strikes.
 */
export function createAdminEnemy({ x, y }) {
  return {
    kind: 'admin',
    x,
    y,
    radius: CONFIG.ENEMIES.admin.radius,
    phase: 'stalk', // 'stalk' | 'telegraph' | 'strike'
    timer: 1.5,
    strikeX: x,
    strikeY: y,
  };
}

export function updateAdminEnemy(enemy, state, dt, hooks) {
  const cfg = CONFIG.ENEMIES.admin;
  const p = state.player;
  const playerCircle = { x: p.x, y: p.y, radius: CONFIG.PLAYER.radius };

  const dx = p.x - enemy.x;
  const dy = p.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;

  if (enemy.phase === 'stalk') {
    enemy.x += (dx / dist) * cfg.speed * dt;
    enemy.y += (dy / dist) * cfg.speed * dt;
    const clamped = clampToArena(enemy.x, enemy.y, enemy.radius, CONFIG.ARENA);
    enemy.x = clamped.x;
    enemy.y = clamped.y;

    enemy.timer -= dt;
    if (enemy.timer <= 0) {
      enemy.strikeX = p.x;
      enemy.strikeY = p.y;
      enemy.phase = 'telegraph';
      enemy.timer = cfg.telegraphSec;
      hooks.onTelegraph?.();
    }
  } else if (enemy.phase === 'telegraph') {
    enemy.timer -= dt;
    if (enemy.timer <= 0) {
      enemy.phase = 'strike';
      enemy.timer = cfg.strikeActiveSec;
    }
  } else if (enemy.phase === 'strike') {
    if (
      circleIntersectsCircle(playerCircle, {
        x: enemy.strikeX,
        y: enemy.strikeY,
        radius: cfg.strikeRadius,
      })
    ) {
      hooks.onHitPlayer?.(enemy.strikeX, enemy.strikeY);
    }
    enemy.timer -= dt;
    if (enemy.timer <= 0) {
      enemy.phase = 'stalk';
      enemy.timer = cfg.cooldownSec;
    }
  }

  // Contact with the Admin cursor itself also hurts
  if (
    circleIntersectsCircle(playerCircle, {
      x: enemy.x,
      y: enemy.y,
      radius: enemy.radius,
    })
  ) {
    hooks.onHitPlayer?.(enemy.x, enemy.y);
  }
}

export function renderAdminEnemy(ctx, enemy) {
  const cfg = CONFIG.ENEMIES.admin;

  ctx.save();
  // Targeted "Delete!" click strike circle
  if (enemy.phase === 'telegraph') {
    const progress = 1 - Math.max(0, enemy.timer / cfg.telegraphSec);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(enemy.strikeX, enemy.strikeY, cfg.strikeRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
    ctx.beginPath();
    ctx.arc(enemy.strikeX, enemy.strikeY, cfg.strikeRadius * progress, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.phase === 'strike') {
    ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(enemy.strikeX, enemy.strikeY, cfg.strikeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Tajawal, Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(STRINGS.ENEMY_LABELS.adminStrike, enemy.strikeX, enemy.strikeY);
  }

  // Admin giant cursor body
  ctx.translate(enemy.x, enemy.y);
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-10, -18);
  ctx.lineTo(16, 4);
  ctx.lineTo(4, 6);
  ctx.lineTo(9, 18);
  ctx.lineTo(2, 21);
  ctx.lineTo(-3, 9);
  ctx.lineTo(-12, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef2f2';
  ctx.font = 'bold 11px Tajawal, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(STRINGS.ENEMY_LABELS.admin, 0, -25);

  ctx.restore();
}
