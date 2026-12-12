import { CONFIG } from '../../config.js';
import { STRINGS } from '../../strings.ar.js';
import { circleIntersectsCircle, circleIntersectsRect, clampToArena } from '../collision.js';

/**
 * Captcha enemy: spawns a 3x3 "I am not a robot" verification grid that
 * telegraphs random squares before electrifying them, plus a roving scanner.
 */
export function createCaptchaEnemy({ x, y }) {
  const cfg = CONFIG.ENEMIES.captcha;
  const gridWidth = cfg.cellSize * cfg.gridCols;
  const gridHeight = cfg.cellSize * cfg.gridRows;

  return {
    kind: 'captcha',
    x: Math.max(CONFIG.ARENA.padding + 20, Math.min(x, CONFIG.ARENA.width - gridWidth - 40)),
    y: Math.max(CONFIG.ARENA.padding + 20, Math.min(y, CONFIG.ARENA.height - gridHeight - 40)),
    scannerX: x + gridWidth / 2,
    scannerY: y + gridHeight / 2,
    scannerVx: cfg.scannerSpeed,
    scannerVy: cfg.scannerSpeed * 0.78,
    phase: 'cooldown', // 'cooldown' | 'telegraph' | 'active'
    timer: 1.4,
    litCells: [],
  };
}

export function updateCaptchaEnemy(enemy, state, dt, hooks) {
  const cfg = CONFIG.ENEMIES.captcha;
  const p = state.player;
  const playerCircle = { x: p.x, y: p.y, radius: CONFIG.PLAYER.radius };

  // Roving scanner orb
  enemy.scannerX += enemy.scannerVx * dt;
  enemy.scannerY += enemy.scannerVy * dt;
  const clamped = clampToArena(enemy.scannerX, enemy.scannerY, cfg.scannerRadius, CONFIG.ARENA);
  if (clamped.x !== enemy.scannerX) enemy.scannerVx *= -1;
  if (clamped.y !== enemy.scannerY) enemy.scannerVy *= -1;
  enemy.scannerX = clamped.x;
  enemy.scannerY = clamped.y;

  if (
    circleIntersectsCircle(playerCircle, {
      x: enemy.scannerX,
      y: enemy.scannerY,
      radius: cfg.scannerRadius,
    })
  ) {
    hooks.onHitPlayer?.(enemy.scannerX, enemy.scannerY);
  }

  enemy.timer -= dt;
  if (enemy.phase === 'cooldown' && enemy.timer <= 0) {
    // Pick 4 cells in the 3x3 grid to telegraph
    const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    enemy.litCells = indices.slice(0, 4);
    enemy.phase = 'telegraph';
    enemy.timer = cfg.telegraphSec;
    hooks.onTelegraph?.();
  } else if (enemy.phase === 'telegraph' && enemy.timer <= 0) {
    enemy.phase = 'active';
    enemy.timer = cfg.activeSec;
  } else if (enemy.phase === 'active') {
    for (const idx of enemy.litCells) {
      const col = idx % cfg.gridCols;
      const row = Math.floor(idx / cfg.gridCols);
      const cellRect = {
        x: enemy.x + col * cfg.cellSize + 4,
        y: enemy.y + row * cfg.cellSize + 4,
        width: cfg.cellSize - 8,
        height: cfg.cellSize - 8,
      };
      if (circleIntersectsRect(playerCircle, cellRect)) {
        hooks.onHitPlayer?.(
          cellRect.x + cellRect.width / 2,
          cellRect.y + cellRect.height / 2
        );
      }
    }
    if (enemy.timer <= 0) {
      enemy.phase = 'cooldown';
      enemy.timer = cfg.cooldownSec;
      enemy.litCells = [];
    }
  }
}

export function renderCaptchaEnemy(ctx, enemy) {
  const cfg = CONFIG.ENEMIES.captcha;
  const totalW = cfg.cellSize * cfg.gridCols;

  ctx.save();
  // Captcha header bar
  ctx.fillStyle = 'rgba(30, 64, 175, 0.85)';
  ctx.fillRect(enemy.x, enemy.y - 26, totalW, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Tajawal, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(STRINGS.ENEMY_LABELS.captcha, enemy.x + totalW / 2, enemy.y - 14);

  // 3x3 cells
  for (let i = 0; i < 9; i += 1) {
    const col = i % cfg.gridCols;
    const row = Math.floor(i / cfg.gridCols);
    const cx = enemy.x + col * cfg.cellSize;
    const cy = enemy.y + row * cfg.cellSize;
    const isLit = enemy.litCells.includes(i);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.25)';
    if (isLit && enemy.phase === 'telegraph') {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
    } else if (isLit && enemy.phase === 'active') {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.62)';
    }

    ctx.fillRect(cx + 2, cy + 2, cfg.cellSize - 4, cfg.cellSize - 4);
    ctx.strokeStyle = isLit && enemy.phase === 'active' ? '#ef4444' : 'rgba(59, 130, 246, 0.55)';
    ctx.lineWidth = isLit ? 2.5 : 1;
    ctx.strokeRect(cx + 2, cy + 2, cfg.cellSize - 4, cfg.cellSize - 4);
  }

  // Roving verification checkmark orb
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(enemy.scannerX, enemy.scannerY, cfg.scannerRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Tahoma, sans-serif';
  ctx.fillText('✓', enemy.scannerX, enemy.scannerY + 1);
  ctx.restore();
}
