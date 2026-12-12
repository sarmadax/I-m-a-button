import { CONFIG } from '../config.js';
import { STRINGS } from '../strings.ar.js';
import { circleIntersectsCircle, distanceBetween } from './collision.js';

/**
 * Pure scoring calculator used by runtime and unit tests.
 */
export function calculateLevelClearBonus(tookDamageThisLevel, levelNumber) {
  const base = CONFIG.PICKUPS.levelClearBonus + levelNumber * 50;
  const cleanBonus = tookDamageThisLevel ? 0 : CONFIG.PICKUPS.noHitLevelBonus;
  return base + cleanBonus;
}

/**
 * Generates deterministic or safe-spaced hyperlink pickups away from player start.
 */
export function spawnLinkPickups(count, playerX, playerY, arena = CONFIG.ARENA) {
  const links = [];
  const margin = arena.padding + 44;
  let attempts = 0;

  while (links.length < count && attempts < 180) {
    attempts += 1;
    const x = margin + Math.random() * (arena.width - margin * 2);
    const y = margin + Math.random() * (arena.height - margin * 2);

    if (distanceBetween(x, y, playerX, playerY) < 120) {
      continue;
    }

    const tooClose = links.some((other) => distanceBetween(x, y, other.x, other.y) < 95);
    if (tooClose) {
      continue;
    }

    links.push({
      id: `link_${links.length}_${attempts}`,
      x,
      y,
      radius: CONFIG.PICKUPS.radius,
      bobPhase: Math.random() * Math.PI * 2,
      collected: false,
    });
  }

  // Fallback grid placement if random sampling ever struggled
  while (links.length < count) {
    const idx = links.length;
    links.push({
      id: `link_fallback_${idx}`,
      x: 150 + ((idx * 170) % (arena.width - 260)),
      y: 120 + ((idx * 130) % (arena.height - 220)),
      radius: CONFIG.PICKUPS.radius,
      bobPhase: idx,
      collected: false,
    });
  }

  return links;
}

/**
 * Updates link pickups and checks if the player unlocks or enters the exit door.
 * @returns {{collectedNow:number, exitJustOpened:boolean, reachedExit:boolean}}
 */
export function updatePickupsAndExit(state, dt, hooks = {}) {
  let collectedNow = 0;
  let exitJustOpened = false;
  let reachedExit = false;

  const playerCircle = {
    x: state.player.x,
    y: state.player.y,
    radius: CONFIG.PLAYER.radius,
  };

  for (const link of state.links) {
    if (link.collected) {
      continue;
    }
    link.bobPhase += dt * 3.4;

    if (circleIntersectsCircle(playerCircle, link)) {
      link.collected = true;
      state.linksCollected += 1;
      state.score += CONFIG.PICKUPS.linkScore;
      collectedNow += 1;

      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * 2 * i) / 8;
        state.particles.push({
          x: link.x,
          y: link.y,
          vx: Math.cos(angle) * 110,
          vy: Math.sin(angle) * 110,
          life: 0.32,
          maxLife: 0.32,
          size: 4,
          color: '#38bdf8',
        });
      }

      hooks.onLinkCollected?.(state.linksCollected, state.linksRequired);
    }
  }

  if (!state.exit.open && state.linksCollected >= state.linksRequired) {
    state.exit.open = true;
    exitJustOpened = true;
    hooks.onExitOpen?.();
  }

  if (state.exit.open) {
    state.exit.pulse += dt * 4;
    const exitCircle = {
      x: state.exit.x,
      y: state.exit.y,
      radius: CONFIG.EXIT.radius,
    };
    if (circleIntersectsCircle(playerCircle, exitCircle)) {
      reachedExit = true;
    }
  }

  return { collectedNow, exitJustOpened, reachedExit };
}

/**
 * Renders hyperlink pickups and the exit door (hidden/dimmed until required links are collected).
 */
export function renderPickupsAndExit(ctx, state) {
  // Draw collectible <a> link nodes
  for (const link of state.links) {
    if (link.collected) {
      continue;
    }
    const bobY = Math.sin(link.bobPhase) * 4;
    ctx.save();
    ctx.translate(link.x, link.y + bobY);

    ctx.fillStyle = '#e0f2fe';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, link.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Classic hyperlink underline & label
    ctx.fillStyle = '#0369a1';
    ctx.font = 'bold 12px Courier New, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('<a>', 0, -1);

    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, 7);
    ctx.lineTo(10, 7);
    ctx.stroke();

    ctx.restore();
  }

  // Exit location is revealed only after collecting the required links
  if (!state.exit.open) {
    return;
  }

  const e = state.exit;
  const glow = 0.5 + 0.5 * Math.sin(e.pulse);
  ctx.save();
  ctx.translate(e.x, e.y);

  ctx.strokeStyle = `rgba(16, 185, 129, ${(0.45 + glow * 0.45).toFixed(2)})`;
  ctx.lineWidth = 4;
  ctx.strokeRect(
    -CONFIG.EXIT.width / 2 - 4,
    -CONFIG.EXIT.height / 2 - 4,
    CONFIG.EXIT.width + 8,
    CONFIG.EXIT.height + 8
  );

  ctx.fillStyle = '#059669';
  ctx.fillRect(-CONFIG.EXIT.width / 2, -CONFIG.EXIT.height / 2, CONFIG.EXIT.width, CONFIG.EXIT.height);

  ctx.strokeStyle = '#ecfdf5';
  ctx.lineWidth = 2;
  ctx.strokeRect(-CONFIG.EXIT.width / 2, -CONFIG.EXIT.height / 2, CONFIG.EXIT.width, CONFIG.EXIT.height);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Tajawal, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(STRINGS.MENU.exitLabel, 0, 0);

  ctx.restore();
}
