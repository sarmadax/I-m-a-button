import { CONFIG } from '../config.js';

/**
 * Draws a 32x32 button reflecting player health onto an offscreen canvas
 * and updates <link id="dynamic-favicon"> with PNG data URLs.
 */
export function createFaviconController() {
  let canvas = null;
  let ctx = null;
  let lastUpdateMs = 0;
  let lastTier = -1;

  function getHealthTier(hp) {
    if (hp <= 0) return 3; // broken
    if (hp <= 2) return 2; // badly cracked
    if (hp === 3) return 1; // cracked
    return 0; // healthy
  }

  function ensureCanvas() {
    if (canvas || typeof document === 'undefined') {
      return;
    }
    canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    ctx = canvas.getContext('2d');
  }

  function drawButtonIcon(tier) {
    ensureCanvas();
    if (!ctx) {
      return null;
    }

    ctx.clearRect(0, 0, 32, 32);

    // Base shadow
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, 2, 6, 28, 21, 5);
    ctx.fill();

    // Button face color by damage tier
    const colors = ['#2563eb', '#3b82f6', '#dc2626', '#64748b'];
    const strokes = ['#93c5fd', '#fde68a', '#fca5a5', '#94a3b8'];

    ctx.fillStyle = colors[tier] || colors[0];
    roundRect(ctx, 2, 4, 28, 20, 5);
    ctx.fill();

    ctx.strokeStyle = strokes[tier] || strokes[0];
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Center dash / label bar
    ctx.fillStyle = tier === 3 ? '#cbd5e1' : '#ffffff';
    ctx.fillRect(9, 12, 14, 3);

    // Cracks or broken X
    if (tier >= 1 && tier < 3) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(7, 5);
      ctx.lineTo(12, 12);
      ctx.lineTo(9, 19);
      if (tier === 2) {
        ctx.moveTo(24, 6);
        ctx.lineTo(19, 14);
        ctx.lineTo(23, 22);
      }
      ctx.stroke();
    } else if (tier === 3) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(9, 8);
      ctx.lineTo(23, 20);
      ctx.moveTo(23, 8);
      ctx.lineTo(9, 20);
      ctx.stroke();
    }

    return canvas.toDataURL('image/png');
  }

  return {
    update(hp, { forceOnDamage = false } = {}) {
      if (typeof document === 'undefined') {
        return;
      }
      const tier = getHealthTier(hp);
      const now = Date.now();

      if (!forceOnDamage && tier === lastTier) {
        return;
      }
      if (!forceOnDamage && now - lastUpdateMs < CONFIG.META.faviconThrottleMs) {
        return;
      }

      const dataUrl = drawButtonIcon(tier);
      if (!dataUrl) {
        return;
      }

      const linkEl = document.getElementById('dynamic-favicon');
      if (linkEl) {
        linkEl.setAttribute('type', 'image/png');
        linkEl.setAttribute('href', dataUrl);
      }

      lastTier = tier;
      lastUpdateMs = now;
    },
  };
}

function roundRect(ctx, x, y, w, h, r) {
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
