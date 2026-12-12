import { CONFIG } from '../../config.js';
import { STRINGS } from '../../strings.ar.js';
import { circleIntersectsCircle, circleIntersectsRect, clampToArena } from '../collision.js';

/**
 * Creates a Cookie enemy: either a patrolling/charging cookie crumb
 * or a sweeping Cookie Consent banner that telegraphs before dropping.
 */
export function createCookieEnemy({ x, y, variant = 'crumb' }) {
  const angle = Math.random() * Math.PI * 2;
  const speed = CONFIG.ENEMIES.cookie.speed;
  return {
    kind: 'cookie',
    variant, // 'crumb' | 'banner'
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: CONFIG.ENEMIES.cookie.radius,
    width: variant === 'banner' ? CONFIG.ARENA.width - CONFIG.ARENA.padding * 2 : 0,
    height: CONFIG.ENEMIES.cookie.bannerHeight,
    phase: 'patrol', // 'patrol' | 'telegraph' | 'charge' | 'cooldown'
    timer: 1.2 + Math.random() * 1.1,
    targetDirX: 1,
    targetDirY: 0,
    bannerY: CONFIG.ARENA.height - CONFIG.ARENA.padding - CONFIG.ENEMIES.cookie.bannerHeight,
  };
}

export function updateCookieEnemy(enemy, state, dt, hooks) {
  const cfg = CONFIG.ENEMIES.cookie;
  const p = state.player;

  if (enemy.variant === 'banner') {
    enemy.timer -= dt;
    if (enemy.phase === 'patrol' && enemy.timer <= 0) {
      enemy.phase = 'telegraph';
      enemy.timer = cfg.bannerTelegraphSec;
      enemy.bannerY =
        Math.random() < 0.5
          ? CONFIG.ARENA.padding + 12
          : CONFIG.ARENA.height - CONFIG.ARENA.padding - cfg.bannerHeight - 12;
      hooks.onTelegraph?.();
    } else if (enemy.phase === 'telegraph' && enemy.timer <= 0) {
      enemy.phase = 'charge';
      enemy.timer = cfg.bannerActiveSec;
    } else if (enemy.phase === 'charge') {
      const rect = {
        x: CONFIG.ARENA.padding,
        y: enemy.bannerY,
        width: enemy.width,
        height: enemy.height,
      };
      if (circleIntersectsRect({ x: p.x, y: p.y, radius: CONFIG.PLAYER.radius }, rect)) {
        hooks.onHitPlayer?.(p.x, enemy.bannerY + enemy.height / 2);
      }
      if (enemy.timer <= 0) {
        enemy.phase = 'patrol';
        enemy.timer = 2.6;
      }
    }
    return;
  }

  // Crumb variant: patrols, telegraphs a lunge at the player, then charges
  enemy.timer -= dt;
  if (enemy.phase === 'patrol') {
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    const clamped = clampToArena(enemy.x, enemy.y, enemy.radius, CONFIG.ARENA);
    if (clamped.x !== enemy.x) enemy.vx *= -1;
    if (clamped.y !== enemy.y) enemy.vy *= -1;
    enemy.x = clamped.x;
    enemy.y = clamped.y;

    if (enemy.timer <= 0) {
      const dx = p.x - enemy.x;
      const dy = p.y - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;
      enemy.targetDirX = dx / dist;
      enemy.targetDirY = dy / dist;
      enemy.phase = 'telegraph';
      enemy.timer = cfg.telegraphSec;
      hooks.onTelegraph?.();
    }
  } else if (enemy.phase === 'telegraph') {
    if (enemy.timer <= 0) {
      enemy.phase = 'charge';
      enemy.timer = cfg.chargeDurationSec;
      enemy.vx = enemy.targetDirX * cfg.chargeSpeed;
      enemy.vy = enemy.targetDirY * cfg.chargeSpeed;
    }
  } else if (enemy.phase === 'charge') {
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    const clamped = clampToArena(enemy.x, enemy.y, enemy.radius, CONFIG.ARENA);
    if (clamped.x !== enemy.x) enemy.vx *= -1;
    if (clamped.y !== enemy.y) enemy.vy *= -1;
    enemy.x = clamped.x;
    enemy.y = clamped.y;

    if (enemy.timer <= 0) {
      enemy.phase = 'patrol';
      enemy.timer = cfg.cooldownSec;
      const angle = Math.atan2(enemy.vy, enemy.vx);
      enemy.vx = Math.cos(angle) * cfg.speed;
      enemy.vy = Math.sin(angle) * cfg.speed;
    }
  }

  if (
    circleIntersectsCircle(
      { x: p.x, y: p.y, radius: CONFIG.PLAYER.radius },
      { x: enemy.x, y: enemy.y, radius: enemy.radius - 2 }
    )
  ) {
    hooks.onHitPlayer?.(enemy.x, enemy.y);
  }
}

export function renderCookieEnemy(ctx, enemy) {
  if (enemy.variant === 'banner') {
    if (enemy.phase === 'patrol') {
      return;
    }
    const x = CONFIG.ARENA.padding;
    const y = enemy.bannerY;
    const w = enemy.width;
    const h = enemy.height;

    ctx.save();
    if (enemy.phase === 'telegraph') {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#d97706';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, w, h);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 16px Tajawal, Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(STRINGS.ENEMY_LABELS.cookieBanner, x + w / 2, y + h / 2);
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  // Telegraph aim line before lunge
  if (enemy.phase === 'telegraph') {
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(enemy.targetDirX * 130, enemy.targetDirY * 130);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.fillStyle = enemy.phase === 'telegraph' ? '#f59e0b' : '#b45309';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cookie chocolate chips
  ctx.fillStyle = '#451a03';
  const chips = [
    [-8, -7],
    [9, -5],
    [-5, 9],
    [7, 8],
    [0, 1],
  ];
  for (const [cx, cy] of chips) {
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
