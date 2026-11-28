// The simulation: a turkey auto-runs across the farmyard while the farmer chases
// from behind. The turkey jumps ovens, knives and fences, slides under washing
// lines, and pecks corn on the way. Three hits — or the farmer closing the gap
// to nothing — and the turkey is caught; reaching the pine forest at 1500 m
// means it escaped Thanksgiving dinner.
import {
  FARMER,
  FIELD,
  GOAL_METRES,
  HEARTS,
  PX_PER_METRE,
  RUN,
  SCORE,
  SPAWN,
  STEP,
  TURKEY,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_CORN = 4;
export const EVENT_FEATHER = 8;
export const EVENT_ESCAPED = 16;

export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_FENCE = 'fence';
export const KIND_LINE = 'line';

// How much the collision boxes forgive (a graze is not a hit).
const SHRINK = 0.16;

const OBSTACLES = {
  [KIND_OVEN]: { width: 76, height: 88 },
  [KIND_KNIFE]: { width: 36, height: 58 },
  [KIND_FENCE]: { width: 34, height: 76 },
  [KIND_LINE]: { width: 110, height: 56 },
};

function makeObstacle(kind, x, rng) {
  const size = OBSTACLES[kind];
  const obstacle = { kind, x, y: FIELD.groundY - size.height, width: size.width, height: size.height, passed: false, wobble: rng ? rng.range(0, Math.PI * 2) : 0 };
  // The washing line's danger is only the rope and the pots hanging from it
  // (a band near the top); below them a sliding turkey slips straight through.
  if (kind === KIND_LINE) {
    obstacle.hitY = obstacle.y;
    obstacle.hitHeight = 18;
  } else {
    obstacle.hitY = obstacle.y;
    obstacle.hitHeight = obstacle.height;
  }
  return obstacle;
}

function makePickup(kind, x, y) {
  return { kind, x, y, taken: false, bob: Math.random() * Math.PI * 2 };
}

export function createWorld(rng) {
  const state = freshState();

  function freshState() {
    return {
      time: 0,
      distance: 0,
      score: 0,
      hearts: HEARTS,
      gap: FARMER.startGap,
      speed: RUN.startSpeed,
      turkey: {
        feetY: FIELD.groundY,
        vy: 0,
        onGround: true,
        sliding: false,
        slideTime: 0,
        invuln: 0,
        runPhase: 0,
      },
      obstacles: [],
      pickups: [],
      obstacleTimer: SPAWN.firstDelay,
      cornTimer: SPAWN.cornInterval * 0.6,
      nextFeatherAt: SPAWN.featherEveryMetres,
      over: null,
      hits: 0,
      cornEaten: 0,
      feathers: 0,
      jumps: 0,
    };
  }

  function reset() {
    Object.assign(state, freshState());
  }

  function currentSpeed() {
    return Math.min(RUN.maxSpeed, RUN.startSpeed + state.distance * RUN.speedPerMetre);
  }

  function spawnInterval() {
    return Math.max(
      SPAWN.intervalMin,
      SPAWN.interval - state.distance * SPAWN.intervalPerMetre,
    );
  }

  function pickPattern() {
    const d = state.distance;
    const roll = rng.next();
    if (d < 60) return [KIND_KNIFE];
    if (d < 160) return roll < 0.5 ? [KIND_FENCE] : [KIND_KNIFE];
    if (d < 320) return roll < 0.4 ? [KIND_OVEN] : roll < 0.7 ? [KIND_FENCE, KIND_KNIFE] : [KIND_LINE];
    if (roll < 0.3) return [KIND_OVEN];
    if (roll < 0.55) return [KIND_LINE];
    if (roll < 0.8) return [KIND_FENCE, KIND_KNIFE];
    return [KIND_KNIFE, KIND_KNIFE, KIND_FENCE];
  }

  function spawnObstacles() {
    const pattern = pickPattern();
    let x = FIELD.width + 60;
    for (const kind of pattern) {
      state.obstacles.push(makeObstacle(kind, x, rng));
      x += OBSTACLES[kind].width + rng.range(140, 210);
    }
  }

  function spawnCornRow() {
    const n = rng.int(3, 5);
    const high = rng.chance(0.45);
    const baseX = FIELD.width + 80;
    for (let i = 0; i < n; i += 1) {
      const y = high
        ? FIELD.groundY - 150 - Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 40
        : FIELD.groundY - 34;
      state.pickups.push(makePickup('corn', baseX + i * 46, y));
    }
  }

  function spawnFeather() {
    state.pickups.push(makePickup('feather', FIELD.width + 120, FIELD.groundY - 170));
    state.nextFeatherAt += SPAWN.featherEveryMetres;
  }

  function turkeyBox() {
    const t = state.turkey;
    const height = t.sliding ? TURKEY.slideHeight : TURKEY.height;
    const shrinkX = TURKEY.width * SHRINK;
    const shrinkY = height * SHRINK;
    return {
      x: TURKEY.x + shrinkX / 2,
      y: t.feetY - height + shrinkY / 2,
      width: TURKEY.width - shrinkX,
      height: height - shrinkY,
    };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function applyHit() {
    const t = state.turkey;
    state.hearts -= 1;
    state.hits += 1;
    state.gap = Math.max(0, state.gap - FARMER.hitCost);
    t.invuln = TURKEY.invulnerableSeconds;
    if (state.hearts <= 0 || state.gap <= 0) {
      state.over = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  // One fixed step. `action` is { jump: boolean, slide: boolean } for this step.
  // Returns a bitmask of events; the caller turns them into sounds and screens.
  function step(dt, action, demo) {
    if (state.over) return 0;
    let events = 0;
    const t = state.turkey;
    state.time += dt;
    state.speed = currentSpeed();

    // --- Turkey vertical motion ---
    if (action.jump && t.onGround && !t.sliding) {
      t.vy = -TURKEY.jumpSpeed;
      t.onGround = false;
      state.jumps += 1;
    }
    if (!t.onGround) {
      t.vy += TURKEY.gravity * dt;
      t.feetY += t.vy * dt;
      if (t.feetY >= FIELD.groundY) {
        t.feetY = FIELD.groundY;
        t.vy = 0;
        t.onGround = true;
      }
    }

    // --- Sliding (only on the ground, released by letting go) ---
    if (action.slide && t.onGround) {
      if (!t.sliding) t.slideTime = 0;
      t.sliding = true;
      t.slideTime += dt;
    } else {
      t.sliding = false;
    }
    if (t.invuln > 0) t.invuln -= dt;
    t.runPhase += dt * (state.speed / 34);

    // --- The run itself: distance, score, the farmer closing in ---
    const metres = (state.speed * dt) / PX_PER_METRE;
    state.distance += metres;
    state.score += metres * SCORE.metre;
    state.gap = Math.max(0, state.gap - FARMER.decayPerSecond * dt);

    if (state.distance >= GOAL_METRES) {
      state.over = 'escaped';
      return EVENT_ESCAPED | EVENT_OVER;
    }
    if (state.gap <= 0) {
      state.over = 'caught';
      return EVENT_OVER;
    }

    // --- Spawning ---
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacles();
      state.obstacleTimer = spawnInterval() * rng.range(0.85, 1.2);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCornRow();
      state.cornTimer = SPAWN.cornInterval * rng.range(0.8, 1.3);
    }
    if (state.distance >= state.nextFeatherAt) spawnFeather();

    // --- Scroll everything left; drop what passed ---
    const dx = state.speed * dt;
    for (const o of state.obstacles) o.x -= dx;
    for (const p of state.pickups) p.x -= dx;
    state.obstacles = state.obstacles.filter((o) => o.x + o.width > -80);
    state.pickups = state.pickups.filter((p) => p.x > -60 && !p.taken);

    // --- Collisions (skipped on the title screen, where the farm just scrolls) ---
    if (!demo) {
      const box = turkeyBox();
      for (const o of state.obstacles) {
        if (o.passed) continue;
        // Cleared once the turkey's feet are above the danger (jumped it);
        // a sliding turkey clears the washing line by passing under its pots.
        if (box.y + box.height < o.hitY + 6) o.passed = true;
        if (!o.passed && t.invuln <= 0 && overlaps(box, { x: o.x, y: o.hitY, width: o.width, height: o.hitHeight })) {
          events |= applyHit();
          o.passed = true;
          if (state.over) return events | EVENT_OVER;
        }
      }
      for (const p of state.pickups) {
        if (p.taken) continue;
        const size = p.kind === 'feather' ? 30 : 26;
        if (overlaps(box, { x: p.x - size / 2, y: p.y - size / 2, width: size, height: size })) {
          p.taken = true;
          if (p.kind === 'corn') {
            state.score += SCORE.corn;
            state.cornEaten += 1;
            state.gap = Math.min(100, state.gap + FARMER.cornBonus);
            events |= EVENT_CORN;
          } else {
            state.score += SCORE.feather;
            state.feathers += 1;
            state.gap = Math.min(100, state.gap + FARMER.featherBonus);
            events |= EVENT_FEATHER;
          }
        }
      }
    }

    // In demo (title screen) mode the world scrolls but nothing can end the run.
    if (demo) {
      state.hearts = HEARTS;
      state.gap = Math.max(state.gap, 40);
      state.distance = 0;
      state.score = 0;
      state.over = null;
    }
    return events;
  }

  return { state, reset, step };
}
