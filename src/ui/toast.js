import { CONFIG } from '../config.js';
import { STRINGS } from '../strings.ar.js';
import { getAchievementInfo } from '../game/achievements.js';

/**
 * Browser-style achievement notification stack.
 */
export function createToastManager() {
  let container = null;

  function ensureContainer() {
    if (container && document.body.contains(container)) {
      return container;
    }
    container = document.createElement('div');
    container.className = 'toast-stack';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
    return container;
  }

  return {
    showAchievement(id) {
      const info = getAchievementInfo(id);
      const stack = ensureContainer();

      const toast = document.createElement('div');
      toast.className = 'browser-toast';
      toast.innerHTML = `
        <div class="browser-toast-kicker">${STRINGS.ACHIEVEMENTS.toastPrefix}</div>
        <div class="browser-toast-title">${info.title}</div>
        <div class="browser-toast-desc">${info.desc}</div>
      `;

      stack.appendChild(toast);
      window.requestAnimationFrame(() => {
        toast.classList.add('is-shown');
      });

      setTimeout(() => {
        toast.classList.remove('is-shown');
        setTimeout(() => {
          if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
          }
        }, 220);
      }, CONFIG.META.toastDurationSec * 1000);
    },
  };
}
