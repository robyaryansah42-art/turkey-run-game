// Keyboard and mouse, reduced to the few things the game needs: a jump, a slide,
// a confirm, a pause, a mute, and a restart. Held keys are sampled every frame;
// presses are queued and handed out once, so a tap is never lost between frames.
export const ACT_JUMP = 1;
export const ACT_SLIDE = 2;
export const ACT_CONFIRM = 4;
export const ACT_PAUSE = 8;
export const ACT_RESTART = 16;
export const ACT_MUTE = 32;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Space', 'Enter', 'ArrowUp', 'KeyW']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const RESTART_KEYS = new Set(['KeyR']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  let queued = 0;
  const held = new Set();
  let pointerJump = false;
  let pointerDownAt = 0;

  function keyDown(event) {
    if (JUMP_KEYS.has(event.code)) {
      if (!event.repeat) queued |= ACT_JUMP;
      held.add('jump');
    }
    if (SLIDE_KEYS.has(event.code)) held.add('slide');
    if (CONFIRM_KEYS.has(event.code) && !event.repeat) queued |= ACT_CONFIRM;
    if (PAUSE_KEYS.has(event.code) && !event.repeat) queued |= ACT_PAUSE;
    if (RESTART_KEYS.has(event.code) && !event.repeat) queued |= ACT_RESTART;
    if (MUTE_KEYS.has(event.code) && !event.repeat) queued |= ACT_MUTE;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  }

  function keyUp(event) {
    if (JUMP_KEYS.has(event.code)) held.delete('jump');
    if (SLIDE_KEYS.has(event.code)) held.delete('slide');
  }

  function pointerDown(event) {
    event.preventDefault();
    pointerDownAt = performance.now();
    pointerJump = true;
  }

  function pointerUp() {
    pointerJump = false;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);

  return {
    // One-shot actions since the last call, plus the keys currently held.
    take() {
      const actions = queued;
      queued = 0;
      let heldBits = 0;
      if (held.has('jump')) heldBits |= ACT_JUMP;
      if (held.has('slide')) heldBits |= ACT_SLIDE;
      if (pointerJump) heldBits |= ACT_JUMP;
      return { pressed: actions, held: heldBits };
    },
    // Where the last pointer press landed, in canvas logical pixels, for buttons.
    pointerPosition(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * 1280,
        y: ((clientY - rect.top) / rect.height) * 720,
      };
    },
    pointerDownAt() {
      return pointerDownAt;
    },
  };
}
