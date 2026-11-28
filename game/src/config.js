// Turkey Escape — Thanksgiving Getaway: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 612 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// How many metres the turkey must cover to reach the pine forest and escape.
export const GOAL_METRES = 1500;
// Pixels of world scrolled per metre of distance.
export const PX_PER_METRE = 12;

export const TURKEY = {
  x: 250,
  width: 74,
  height: 62,
  slideHeight: 34,
  jumpSpeed: 900,
  gravity: 1900,
  invulnerableSeconds: 1.6,
};

export const RUN = {
  startSpeed: 330,
  maxSpeed: 580,
  // Extra px/s gained per metre travelled (ramps the chase as the run goes on).
  speedPerMetre: 0.16,
};

export const HEARTS = 3;

// The farmer's gap: 100 = far behind and relaxed, 0 = he has grabbed the turkey.
// A hit costs a heart and drags him much closer; corn buys a little room back.
export const FARMER = {
  startGap: 78,
  hitCost: 24,
  cornBonus: 3,
  featherBonus: 8,
  // Gap lost per second just for dawdling.
  decayPerSecond: 0.9,
};

export const SPAWN = {
  // Seconds between obstacle groups; shrinks as the run goes on.
  firstDelay: 1.1,
  interval: 1.15,
  intervalMin: 0.62,
  intervalPerMetre: 0.00035,
  cornInterval: 1.9,
  featherEveryMetres: 420,
};

export const SCORE = { corn: 10, feather: 50, metre: 1 };

export const PALETTE = {
  skyTop: '#2b1d4e',
  skyMid: '#b8452e',
  skyLow: '#f2a541',
  sun: '#ffd97a',
  hillFar: '#5d3a5e',
  hillNear: '#43305a',
  barn: '#6e2f24',
  barnRoof: '#4a1e16',
  ground: '#7a4a26',
  groundTop: '#4d7a35',
  grass: '#6fae4e',
  fence: '#8a5a2e',
  tree: '#2f5230',
  pine: '#1e4d2b',
  turkeyBody: '#8a5230',
  turkeyDark: '#5f3820',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a3b'],
  turkeyHead: '#e8e0d0',
  wattle: '#e5534b',
  beak: '#f2a541',
  leg: '#e8a33c',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9c27a',
  ovenBody: '#26221f',
  ovenDoor: '#3a3230',
  ovenFire: '#ff9a2e',
  ovenGlow: '#ffb347',
  knifeBlade: '#d7dde6',
  knifeHandle: '#4a2c14',
  knifeEdge: '#f4f7fa',
  corn: '#f2c94c',
  cornHusk: '#5da24a',
  feather: '#ffd94d',
  panel: 'rgba(24, 16, 40, 0.82)',
  panelEdge: '#f2a541',
  text: '#fdf6e3',
  muted: '#d9c9a8',
  danger: '#ff5a4e',
  good: '#7ee787',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-escape.best';
