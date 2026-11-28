// The staged scenes behind ?shot=title|play|caught|escaped (with &seed=N).
// Each one plays the real rules forward from a fresh world, steered by a small
// autopilot, so the frame is what a short game really looks like and the same
// seed always gives the same frame. The play pilot jumps in time and slides
// under lines; the caught pilot is a panicked bird that jumps far too late;
// the escaped run starts 120 m from the forest so the pilot can finish it.
import { FIELD, GOAL_METRES, STEP, TURKEY } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const PLAY_SECONDS = 24;
const LIMIT_SECONDS = 900;
const SAMPLE = 1 / 30;

function nextObstacle(state) {
  let best = null;
  for (const o of state.obstacles) {
    if (o.x + o.width < TURKEY.x - 10) continue;
    if (!best || o.x < best.x) best = o;
  }
  return best;
}

function timeToReach(state, obstacle) {
  if (!obstacle) return Infinity;
  return Math.max(0, (obstacle.x - TURKEY.x) / state.speed);
}

// Good pilot: jump when an obstacle is a jump's flight-time away, slide under
// lines when close, and stay on the ground otherwise.
function goodPilot(state) {
  const o = nextObstacle(state);
  if (!o) return { jump: false, slide: false };
  const t = timeToReach(state, o);
  if (o.kind === 'line') {
    if (t < 0.45) return { jump: false, slide: true };
    return { jump: false, slide: false };
  }
  // Jump early enough to clear the widest oven, late enough to look natural.
  const lead = 0.32;
  if (t < lead && state.turkey.onGround) return { jump: true, slide: false };
  return { jump: false, slide: false };
}

// Panicked pilot: reacts only when the obstacle is almost on the turkey,
// so it clips ovens and gets caught as a hurried player would.
function panickedPilot(state) {
  const o = nextObstacle(state);
  if (!o) return { jump: false, slide: false };
  const t = timeToReach(state, o);
  if (o.kind === 'line') {
    if (t < 0.2) return { jump: false, slide: true };
    return { jump: false, slide: false };
  }
  if (t < 0.06 && state.turkey.onGround) return { jump: true, slide: false };
  return { jump: false, slide: false };
}

function runFor(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.step(STEP, pilot(world.state), false) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (title, play, caught or escaped; anything else
 * is title) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, goodPilot);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'caught') {
    // One heart left and the farmer already breathing down its neck, so the
    // first clipped obstacle ends the run for real.
    world.state.hearts = 1;
    world.state.gap = 30;
    runFor(world, LIMIT_SECONDS, panickedPilot);
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  if (name === 'escaped') {
    // The staged run starts 120 m out, so carry the score the run would
    // already have earned — the end screen must read consistently.
    world.state.distance = GOAL_METRES - 120;
    world.state.score = GOAL_METRES - 120;
    runFor(world, LIMIT_SECONDS, goodPilot);
    return { screen: SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  runFor(world, TITLE_SECONDS, () => ({ jump: false, slide: false }));
  // Title scene: a calm farmyard, turkey trotting in place, farmer lurking.
  world.state.distance = 0;
  return { screen: SCREEN_TITLE, best: 0 };
}
