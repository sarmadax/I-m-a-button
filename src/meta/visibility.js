/**
 * Handles document visibilitychange (tab switching):
 * pauses active gameplay safely with zero time jumps, rotates sarcastic hidden titles,
 * and triggers return dialogue when the player switches back.
 */
export function createVisibilityController({ onHideDuringPlay, onReturnToTab }) {
  function handleVisibilityChange() {
    if (document.hidden) {
      onHideDuringPlay?.();
    } else {
      onReturnToTab?.();
    }
  }

  document.addEventListener('visibilitychange', handleVisibilityChange);

  return {
    destroy() {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    },
  };
}
