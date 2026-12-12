/**
 * Unified keyboard and multi-touch virtual joystick + dash input manager.
 * Separates continuous held directions from edge-triggered actions and clears on blur.
 */
export function createInputManager({ onUnlockAudio }) {
  const heldKeys = new Set();
  const justPressed = {
    dash: false,
    pause: false,
  };

  // Virtual touch joystick state (active on mobile / touch screens)
  const joy = {
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    maxRadius: 46,
  };

  let joystickEl = null;
  let knobEl = null;
  let dashBtnEl = null;
  let activePlaying = false;

  const MOVEMENT_KEYS = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'Space',
  ]);

  function onKeyDown(event) {
    onUnlockAudio?.();

    if (event.code === 'Escape' || event.code === 'KeyP') {
      if (!event.repeat) {
        justPressed.pause = true;
      }
      return;
    }

    if ((event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') && !event.repeat) {
      justPressed.dash = true;
    }

    if (activePlaying && MOVEMENT_KEYS.has(event.code)) {
      event.preventDefault();
    }

    heldKeys.add(event.code);
  }

  function onKeyUp(event) {
    heldKeys.delete(event.code);
  }

  function clearAll() {
    heldKeys.clear();
    justPressed.dash = false;
    justPressed.pause = false;
    resetJoystick();
  }

  function resetJoystick() {
    joy.pointerId = null;
    joy.dx = 0;
    joy.dy = 0;
    if (knobEl) {
      knobEl.style.transform = 'translate3d(0px, 0px, 0px)';
    }
    if (joystickEl) {
      joystickEl.classList.remove('is-active');
    }
  }

  function updateJoystickFromPointer(clientX, clientY) {
    const rawX = clientX - joy.originX;
    const rawY = clientY - joy.originY;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(dist, joy.maxRadius);
    const angle = Math.atan2(rawY, rawX);
    const offsetX = dist > 0 ? Math.cos(angle) * clamped : 0;
    const offsetY = dist > 0 ? Math.sin(angle) * clamped : 0;

    joy.dx = offsetX / joy.maxRadius;
    joy.dy = offsetY / joy.maxRadius;

    if (knobEl) {
      knobEl.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0px)`;
    }
  }

  function handleJoyPointerDown(event) {
    onUnlockAudio?.();
    if (joy.pointerId !== null) {
      return;
    }
    event.preventDefault();
    const rect = joystickEl.getBoundingClientRect();
    joy.pointerId = event.pointerId;
    joy.originX = rect.left + rect.width / 2;
    joy.originY = rect.top + rect.height / 2;
    joystickEl.classList.add('is-active');
    try {
      joystickEl.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events without pointer capture
    }
    updateJoystickFromPointer(event.clientX, event.clientY);
  }

  function handleJoyPointerMove(event) {
    if (event.pointerId !== joy.pointerId) {
      return;
    }
    event.preventDefault();
    updateJoystickFromPointer(event.clientX, event.clientY);
  }

  function handleJoyPointerUp(event) {
    if (event.pointerId !== joy.pointerId) {
      return;
    }
    event.preventDefault();
    resetJoystick();
  }

  function handleDashPointerDown(event) {
    onUnlockAudio?.();
    event.preventDefault();
    justPressed.dash = true;
  }

  function attachTouchControls(joyContainer, joyKnob, dashButton) {
    detachTouchControls();
    joystickEl = joyContainer;
    knobEl = joyKnob;
    dashBtnEl = dashButton;

    if (joystickEl) {
      joystickEl.addEventListener('pointerdown', handleJoyPointerDown);
      joystickEl.addEventListener('pointermove', handleJoyPointerMove);
      joystickEl.addEventListener('pointerup', handleJoyPointerUp);
      joystickEl.addEventListener('pointercancel', handleJoyPointerUp);
    }
    if (dashBtnEl) {
      dashBtnEl.addEventListener('pointerdown', handleDashPointerDown);
    }
  }

  function detachTouchControls() {
    if (joystickEl) {
      joystickEl.removeEventListener('pointerdown', handleJoyPointerDown);
      joystickEl.removeEventListener('pointermove', handleJoyPointerMove);
      joystickEl.removeEventListener('pointerup', handleJoyPointerUp);
      joystickEl.removeEventListener('pointercancel', handleJoyPointerUp);
    }
    if (dashBtnEl) {
      dashBtnEl.removeEventListener('pointerdown', handleDashPointerDown);
    }
    joystickEl = null;
    knobEl = null;
    dashBtnEl = null;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearAll);

  return {
    setPlaying(isPlaying) {
      activePlaying = Boolean(isPlaying);
      if (!activePlaying) {
        clearAll();
      }
    },
    attachTouchControls,
    detachTouchControls,
    clearAll,
    getMoveVector() {
      let x = 0;
      let y = 0;
      if (heldKeys.has('ArrowLeft') || heldKeys.has('KeyA')) x -= 1;
      if (heldKeys.has('ArrowRight') || heldKeys.has('KeyD')) x += 1;
      if (heldKeys.has('ArrowUp') || heldKeys.has('KeyW')) y -= 1;
      if (heldKeys.has('ArrowDown') || heldKeys.has('KeyS')) y += 1;

      if (Math.abs(joy.dx) > 0.1 || Math.abs(joy.dy) > 0.1) {
        x += joy.dx;
        y += joy.dy;
      }

      const len = Math.hypot(x, y);
      if (len > 1) {
        x /= len;
        y /= len;
      }
      return { x, y };
    },
    consumeDash() {
      const triggered = justPressed.dash;
      justPressed.dash = false;
      return triggered;
    },
    consumePause() {
      const triggered = justPressed.pause;
      justPressed.pause = false;
      return triggered;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAll);
      detachTouchControls();
    },
  };
}
