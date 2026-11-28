// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and game over. ?seed=N fixes the farm's layout. ?shot=title|play|
// caught|escaped (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRng } from './rng.js';
import { createAudio } from './audio.js';
import {
  EVENT_CORN,
  EVENT_ESCAPED,
  EVENT_FEATHER,
  EVENT_HIT,
  EVENT_OVER,
  createWorld,
} from './world.js';
import {
  ACT_CONFIRM,
  ACT_JUMP,
  ACT_MUTE,
  ACT_PAUSE,
  ACT_RESTART,
  ACT_SLIDE,
  createInput,
} from './input.js';
import {
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRng(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

// Test and automation hooks: the playtest drives the game through these.
window.__game = {
  get state() {
    return world.state;
  },
  get screen() {
    return currentScreen;
  },
  start() {
    startRun();
  },
  forceWin() {
    world.state.distance = 1495;
  },
  forceLose() {
    world.state.hearts = 1;
    world.state.gap = 2;
  },
  restart() {
    startRun();
  },
};

let currentScreen = SCREEN_TITLE;

function runShot(name) {
  const scene = stageShot(name, world);
  currentScreen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startRun() {
    world.reset();
    accumulator = 0;
    currentScreen = SCREEN_PLAY;
    announce(`Running! Reach the forest, 1500 metres away. ${world.state.hearts} hearts.`);
  }

  function endRun() {
    currentScreen = SCREEN_OVER;
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    if (world.state.over === 'escaped') {
      audio.escaped();
      announce(`Escaped! Score ${Math.floor(world.state.score)}. Best ${best}.`);
    } else {
      audio.caught();
      announce(`Caught! Score ${Math.floor(world.state.score)}. Best ${best}.`);
    }
  }

  function pointInButton(point, rect) {
    return (
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
    );
  }

  function clickAt(clientX, clientY) {
    const point = input.pointerPosition(clientX, clientY);
    const buttons = renderer.getButtons();
    if (currentScreen === SCREEN_TITLE && buttons.start && pointInButton(point, buttons.start)) {
      audio.unlock();
      audio.click();
      startRun();
      return true;
    }
    if (currentScreen === SCREEN_OVER && buttons.restart && pointInButton(point, buttons.restart)) {
      audio.unlock();
      audio.click();
      startRun();
      return true;
    }
    return false;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (clickAt(event.clientX, event.clientY)) return;
    if (currentScreen === SCREEN_PLAY) audio.unlock();
  });

  function handleActions() {
    const { pressed, held } = input.take();
    if (pressed & ACT_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (currentScreen === SCREEN_TITLE && pressed & ACT_CONFIRM) {
      audio.unlock();
      startRun();
    } else if (currentScreen === SCREEN_OVER && (pressed & (ACT_CONFIRM | ACT_RESTART))) {
      audio.unlock();
      startRun();
    } else if (currentScreen === SCREEN_PLAY && pressed & ACT_PAUSE) {
      currentScreen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (currentScreen === SCREEN_PAUSED && pressed & (ACT_PAUSE | ACT_CONFIRM)) {
      currentScreen = SCREEN_PLAY;
      announce('Running!');
    }
    // Jump is edge-triggered (a tap jumps) as well as held: a quick Space tap
    // must not be lost between frames.
    const jumpPressed = (pressed & ACT_JUMP) !== 0 || (held & ACT_JUMP) !== 0;
    return { held, jumpPressed };
  }

  function step(held, jumpPressed) {
    if (currentScreen === SCREEN_TITLE) {
      // The farmyard scrolls behind the title; nothing can end the run there.
      world.step(STEP, { jump: false, slide: false }, true);
      return;
    }
    const events = world.step(
      STEP,
      { jump: jumpPressed, slide: (held & ACT_SLIDE) !== 0 },
      false,
    );
    if (events & EVENT_CORN) audio.corn();
    if (events & EVENT_FEATHER) audio.feather();
    if (events & EVENT_HIT) {
      audio.hit();
      announce(
        world.state.hearts === 1
          ? 'Hit! 1 heart left — the farmer is close!'
          : `Hit! ${world.state.hearts} hearts left.`,
      );
    }
    if (events & EVENT_ESCAPED) announce('Escaped!');
    if (events & EVENT_OVER) endRun();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const { held, jumpPressed } = handleActions();
    if (currentScreen === SCREEN_TITLE || currentScreen === SCREEN_PLAY) {
      while (accumulator >= STEP && (currentScreen === SCREEN_TITLE || currentScreen === SCREEN_PLAY)) {
        step(held, jumpPressed);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, currentScreen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && currentScreen === SCREEN_PLAY) {
      currentScreen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Turkey Escape. Press Space or click Start to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
