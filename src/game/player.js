import { CONFIG } from '../config.js';
import { STRINGS } from '../strings.ar.js';
import { clampToArena } from './collision.js';

/**
 * Updates player movement, dash physics, invulnerability timers, and squash-and-stretch.
 */
export function updatePlayer(state, input, dt, hooks = {}) {
  const p = state.player;
  p.prevX = p.x;
  p.prevY = p.y;

  if (p.invulnTimer > 0) {
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  }
  if (p.dashCooldown > 0) {
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  }
  if (p.pressAnim > 0) {
    p.pressAnim = Math.max(0, p.pressAnim - dt * 5);
  }

  // Smoothly settle squash-and-stretch back toward 1
  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  const move = input.getMoveVector();
  if (Math.hypot(move.x, move.y) > 0.15) {
    const len = Math.hypot(move.x, move.y);
    p.facingX = move.x / len;
    p.facingY = move.y / len;
  }

  // Trigger dash when ready
  if (input.consumeDash() && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    const dirX = Math.hypot(move.x, move.y) > 0.15 ? p.facingX : p.facingX || 1;
    const dirY = Math.hypot(move.x, move.y) > 0.15 ? p.facingY : p.facingY || 0;
    const len = Math.hypot(dirX, dirY) || 1;

    p.dashDirX = dirX / len;
    p.dashDirY = dirY / len;
    p.dashTimer = CONFIG.PLAYER.dashDurationSec;
    p.dashCooldown = CONFIG.PLAYER.dashCooldownSec;
    p.invulnTimer = Math.max(p.invulnTimer, CONFIG.PLAYER.dashInvulnSec);
    p.squashX = 1.28;
    p.squashY = 0.76;
    p.pressAnim = 1;

    hooks.onDash?.();
  }

  if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.vx = p.dashDirX * CONFIG.PLAYER.dashSpeed;
    p.vy = p.dashDirY * CONFIG.PLAYER.dashSpeed;

    // Emit subtle dash trail particles
    if (Math.random() < 0.65) {
      state.particles.push({
        x: p.x,
        y: p.y,
        vx: -p.dashDirX * 45 + (Math.random() - 0.5) * 35,
        vy: -p.dashDirY * 45 + (Math.random() - 0.5) * 35,
        life: 0.25,
        maxLife: 0.25,
        size: 5,
        color: '#60a5fa',
      });
    }
  } else {
    // Accelerate toward input vector
    p.vx += move.x * CONFIG.PLAYER.accel * dt;
    p.vy += move.y * CONFIG.PLAYER.accel * dt;

    // Exponential friction for snappy control without sliding uncontrollably
    const damping = Math.exp(-CONFIG.PLAYER.friction * dt);
    p.vx *= damping;
    p.vy *= damping;

    const speed = Math.hypot(p.vx, p.vy);
    if (speed > CONFIG.PLAYER.maxSpeed) {
      const scale = CONFIG.PLAYER.maxSpeed / speed;
      p.vx *= scale;
      p.vy *= scale;
    }
  }

  // Slow down player if touching a Level 4 broken row or Not-Responding slow aura
  const speedMultiplier = p.slowFactor || 1;
  p.x += p.vx * speedMultiplier * dt;
  p.y += p.vy * speedMultiplier * dt;
  p.slowFactor = 1;

  const clamped = clampToArena(p.x, p.y, CONFIG.PLAYER.radius, CONFIG.ARENA);
  p.x = clamped.x;
  p.y = clamped.y;
  if (clamped.hitWall) {
    p.vx *= 0.25;
    p.vy *= 0.25;
  }
}

/**
 * Applies damage to the player if not invulnerable, triggering hitstop, shake, and particles.
 * @returns {boolean} True if damage was actually applied.
 */
export function damagePlayer(state, sourceX, sourceY, hooks = {}) {
  const p = state.player;
  if (p.invulnTimer > 0 || p.hp <= 0) {
    return false;
  }

  p.hp = Math.max(0, p.hp - 1);
  p.invulnTimer = CONFIG.PLAYER.hitInvulnSec;
  p.squashX = 0.72;
  p.squashY = 1.32;
  p.pressAnim = 1;
  state.tookDamageThisLevel = true;

  // Knockback impulse away from hazard
  const dx = p.x - sourceX;
  const dy = p.y - sourceY;
  const dist = Math.hypot(dx, dy) || 1;
  p.vx = (dx / dist) * 280;
  p.vy = (dy / dist) * 280;

  if (!state.settings.reducedMotion) {
    state.hitstopTimer = CONFIG.PLAYER.hitstopSec;
    state.shakeTime = 0.24;
    state.shakeIntensity = 9;
    state.flashAlpha = 0.3;
  }

  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
    const spd = 90 + Math.random() * 140;
    state.particles.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      life: 0.35 + Math.random() * 0.15,
      maxLife: 0.5,
      size: 4 + Math.random() * 3,
      color: i % 2 === 0 ? '#ef4444' : '#ffffff',
    });
  }

  hooks.onDamage?.(p.hp);
  return true;
}

/**
 * Renders the sentient 3D beveled button player on the 2D Canvas.
 */
export function renderPlayer(ctx, state, alpha) {
  const p = state.player;
  const rx = p.prevX + (p.x - p.prevX) * alpha;
  const ry = p.prevY + (p.y - p.prevY) * alpha;

  // Blink gently during post-hit invulnerability without exceeding 3Hz flash limit
  if (p.invulnTimer > 0 && p.dashTimer <= 0) {
    const blinkPhase = Math.floor(p.invulnTimer * 5) % 2;
    if (blinkPhase === 0) {
      ctx.globalAlpha = 0.52;
    }
  }

  ctx.save();
  ctx.translate(rx, ry);
  ctx.scale(p.squashX, p.squashY);

  const w = CONFIG.PLAYER.width;
  const h = CONFIG.PLAYER.height;
  const pressOffset = p.pressAnim * 3;
  const radius = 8;

  // Ground shadow / 3D bevel base
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, -w / 2, -h / 2 + 5, w, h, radius);
  ctx.fill();

  // Button face color shifts slightly when dashing or at 1 HP
  let faceColor = '#2563eb';
  let borderColor = '#93c5fd';
  if (p.dashTimer > 0) {
    faceColor = '#10b981';
    borderColor = '#a7f3d0';
  } else if (p.hp === 1) {
    faceColor = '#dc2626';
    borderColor = '#fca5a5';
  }

  ctx.fillStyle = faceColor;
  drawRoundedRect(ctx, -w / 2, -h / 2 + pressOffset, w, h, radius);
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  // Cracks on low health to mirror favicon damage
  if (p.hp <= 2) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-w * 0.28, -h * 0.4 + pressOffset);
    ctx.lineTo(-w * 0.14, -h * 0.05 + pressOffset);
    ctx.lineTo(-w * 0.2, h * 0.25 + pressOffset);
    if (p.hp === 1) {
      ctx.moveTo(w * 0.24, h * 0.35 + pressOffset);
      ctx.lineTo(w * 0.12, 0 + pressOffset);
      ctx.lineTo(w * 0.2, -h * 0.3 + pressOffset);
    }
    ctx.stroke();
  }

  // Arabic button label
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Tajawal, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(STRINGS.MENU.playerButtonLabel, 0, pressOffset + 1);

  // Dash invulnerability shield ring
  if (p.invulnTimer > 0 && p.dashTimer <= 0 && p.invulnTimer <= CONFIG.PLAYER.dashInvulnSec) {
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, CONFIG.PLAYER.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
