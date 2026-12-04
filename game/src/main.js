// VOIDLIGHT SURVEY — the game loop, the state machine (menu / playing / paused /
// won / lost), the deterministic ?scene= presets for screenshots, and the window.__game
// hook for scripted play. Fully playable with no URL parameters at all.

import { DEFAULT_SEED, SCAN_RANGE, STEP, VIEW } from './config.js';
import { createInput, endStep, readThrust, wasPressed } from './input.js';
import { createWorld, nearestBody, nearestTarget, stepWorld } from './world.js';
import { createShip, isWrecked, stepShip } from './ship.js';
import { addLog, completeScan, stepParticles, stepScan, tryStartScan } from './scan.js';
import { draw } from './render.js';
import { computeScore, formatTime, showOverlay, showToast, updateHud } from './hud.js';
import { ensureAudio, loseTone, scanChime, scanTick, thud, toggleMute, winFanfare } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

/** Build a fresh game state for `seed`. */
export function createState(seed) {
  return {
    mode: 'menu',
    seed,
    world: createWorld(seed),
    ship: createShip(),
    fuel: 100,
    hull: 100,
    salvage: 0,
    data: 0,
    clock: 0,
    scan: null,
    target: null,
    log: [],
    toast: null,
    particles: [],
    camera: { x: 0, y: 0 },
    shake: 0,
    won: false,
    score: 0,
    loseReason: '',
    muted: false,
  };
}

let state = createState(DEFAULT_SEED);
const input = createInput(canvas);
let time = 0;
let lastTimestamp = 0;
let accumulator = 0;
let tickCount = 0;

/** Parse ?seed= and ?scene= from the URL. */
function readParams() {
  const params = new URLSearchParams(window.location.search);
  const seedText = params.get('seed');
  const seed = seedText === null || seedText === '' ? DEFAULT_SEED : (parseInt(seedText, 10) || DEFAULT_SEED);
  return { seed, scene: params.get('scene') || '' };
}

/** Start a new survey from the menu state, keeping the same seed. */
function restart() {
  const seed = state.seed;
  state = createState(seed);
  state.mode = 'playing';
  addLog(state, 'Survey launched. SS Lumen leaving Haven — chart all 8 worlds.');
  showToast(state, 'Survey launched — chart all 8 worlds!', time);
  showOverlay('', state);
}

/** End the run as a loss with `reason`. */
function lose(reason) {
  if (state.mode !== 'playing') return;
  state.mode = 'lost';
  state.loseReason = reason;
  loseTone();
  showOverlay('lost', state);
}

/** End the run as a win once all eight worlds are surveyed. */
function win() {
  if (state.mode !== 'playing') return;
  state.mode = 'won';
  state.score = computeScore(state);
  winFanfare();
  addLog(state, `Survey complete — final score ${state.score}.`);
  showToast(state, `SURVEY COMPLETE — score ${state.score}`, time);
  showOverlay('won', state);
}

/** One fixed simulation step while playing. */
function step(dt) {
  const thrust = readThrust(input);
  const event = stepShip(state, thrust, dt);
  if (event === 'asteroid') {
    thud();
    addLog(state, 'Hull impact — asteroid strike (-8 hull).');
    showToast(state, 'Asteroid strike! Hull -8', time);
  }
  if (event === 'refuel' && Math.floor(time * 2) !== Math.floor((time - dt) * 2)) {
    showToast(state, 'Refuelling at Haven…', time);
  }
  stepWorld(state.world, dt);
  const scanResult = stepScan(state, dt);
  if (scanResult === 'done') {
    scanChime();
    const last = state.log[state.log.length - 1];
    if (last) showToast(state, last.text, time);
    if (state.won) win();
  } else if (scanResult === 'broke') {
    showToast(state, 'Scan broken — drifted out of range.', time);
  } else if (state.scan && tickCount % 30 === 0) {
    scanTick();
  }
  stepParticles(state, dt);
  state.clock += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
  if (isWrecked(state)) {
    if (state.fuel <= 0) lose('Out of fuel — the Lumen drifts dark among the stars.');
    else lose('Hull breached — the Lumen is lost.');
  }
}

/** Handle one-off keys and the mouse click for this frame. */
function handleInput() {
  if (wasPressed(input, 'KeyM')) {
    state.muted = toggleMute();
    showToast(state, state.muted ? 'Sound muted [M]' : 'Sound on [M]', time);
  }
  if (state.mode === 'menu') {
    if (wasPressed(input, 'Enter') || wasPressed(input, 'Space') || input.clicked) {
      ensureAudio();
      restart();
    }
    return;
  }
  if (state.mode === 'won' || state.mode === 'lost') {
    if (wasPressed(input, 'KeyR') || wasPressed(input, 'Enter') || input.clicked) restart();
    return;
  }
  if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape')) {
    state.mode = state.mode === 'paused' ? 'playing' : 'paused';
    showOverlay(state.mode === 'paused' ? 'paused' : '', state);
  }
  if (wasPressed(input, 'KeyR')) restart();
  if (state.mode !== 'playing') return;
  if (wasPressed(input, 'KeyE')) {
    if (tryStartScan(state)) {
      showToast(state, `Scanning ${state.scan.target.name}…`, time);
    } else {
      showToast(state, 'No world in scan range — fly closer.', time);
    }
  }
  if (input.clicked) {
    ensureAudio();
    const worldX = input.clicked.x + state.camera.x;
    const worldY = input.clicked.y + state.camera.y;
    const body = nearestBody(state.world, worldX, worldY);
    if (body && body.distance < 220) {
      state.target = body;
      showToast(state, `Target locked: ${body.target.name}`, time);
    } else {
      state.target = nearestTarget(state.world, state.ship.x, state.ship.y, SCAN_RANGE + 400);
    }
  }
}

/** The frame loop: fixed-step simulation, then one draw and one HUD refresh. */
function frame(timestamp) {
  const now = timestamp / 1000;
  if (lastTimestamp === 0) lastTimestamp = now;
  const elapsed = Math.min(0.25, now - lastTimestamp);
  lastTimestamp = now;
  time = now;
  accumulator += elapsed;
  handleInput();
  if (state.mode === 'playing') {
    while (accumulator >= STEP) {
      step(STEP);
      accumulator -= STEP;
      tickCount += 1;
      if (state.mode !== 'playing') break;
    }
  } else {
    accumulator = 0;
  }
  draw(ctx, state, time);
  updateHud(state, time);
  endStep(input);
  window.requestAnimationFrame(frame);
}

// ---- screenshot scenes (?scene=menu|orbit|scan|survey) -------------------------
// Each preset is a real game state, set up in place: the same rules, the same world,
// only the ship, the log and the numbers are placed where a player would have put them.

function applyScene(name) {
  if (name === 'orbit') {
    state.mode = 'playing';
    state.ship.x = 1950;
    state.ship.y = 550;
    state.ship.vx = 110;
    state.ship.vy = 40;
    state.ship.angle = -0.4;
    state.ship.thrusting = true;
    state.fuel = 72;
    state.hull = 88;
    state.salvage = 240;
    state.data = 3;
    state.clock = 252;
    for (const id of ['ember', 'verdant', 'frost']) {
      const planet = state.world.planets.find((p) => p.id === id);
      planet.surveyed = true;
    }
    state.log = [];
    state.clock = 96; addLog(state, 'Surveyed Ember — Ore charted (+120 salvage).');
    state.clock = 178; addLog(state, 'Surveyed Verdant — Biomass charted (+130 salvage).');
    state.clock = 252; addLog(state, 'Surveyed Frost — Ice charted (+100 salvage).');
    state.target = { kind: 'planet', target: state.world.planets.find((p) => p.id === 'tide'), distance: 120 };
    showToast(state, 'Approaching Tide — lock target and scan.', time);
    showOverlay('', state);
  } else if (name === 'scan') {
    state.mode = 'playing';
    state.ship.x = 470;
    state.ship.y = 330;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = Math.PI;
    state.fuel = 81;
    state.hull = 95;
    state.salvage = 130;
    state.data = 1;
    state.clock = 118;
    const verdant = state.world.planets.find((p) => p.id === 'verdant');
    verdant.surveyed = true;
    state.log = [];
    state.clock = 64; addLog(state, 'Surveyed Verdant — Biomass charted (+130 salvage).');
    state.clock = 118;
    const ember = state.world.planets.find((p) => p.id === 'ember');
    state.scan = { kind: 'planet', target: ember, progress: 0.55 };
    state.target = { kind: 'planet', target: ember, distance: 92 };
    showToast(state, 'Scanning Ember… hold position.', time);
    showOverlay('', state);
  } else if (name === 'survey') {
    state.mode = 'won';
    for (const planet of state.world.planets) planet.surveyed = true;
    for (const anomaly of state.world.anomalies) anomaly.found = true;
    state.data = 8;
    state.salvage = 640;
    state.clock = 612;
    state.ship.x = 1200;
    state.ship.y = 660;
    state.ship.angle = -Math.PI / 2;
    state.fuel = 41;
    state.hull = 92;
    state.log = [];
    const entries = [
      [58, 'Surveyed Ember — Ore charted (+120 salvage).'],
      [131, 'Surveyed Verdant — Biomass charted (+130 salvage).'],
      [204, 'Anomaly logged: Derelict Freighter — salvage recovered (+150).'],
      [289, 'Surveyed Frost — Ice charted (+100 salvage).'],
      [341, 'Surveyed Tide — Biomass charted (+140 salvage).'],
      [427, 'Surveyed Rust — Ore charted (+110 salvage).'],
      [502, 'Surveyed Hollow — Relics charted (+150 salvage).'],
      [573, 'Surveyed Gilt — Helium-3 charted (+160 salvage).'],
      [612, 'Surveyed Haven — home station charted.'],
    ];
    for (const [at, text] of entries) {
      state.clock = at;
      addLog(state, text);
    }
    state.clock = 612;
    state.score = computeScore(state);
    addLog(state, `Survey complete — final score ${state.score}.`);
    showOverlay('won', state);
  } else {
    state.mode = 'menu';
    showOverlay('menu', state);
  }
}

// ---- boot ---------------------------------------------------------------------

const params = readParams();
state = createState(params.seed);
state.mode = 'menu';
showOverlay('menu', state);
applyScene(params.scene);
draw(ctx, state, 0);
updateHud(state, 0);

document.getElementById('scan-btn').addEventListener('click', () => {
  ensureAudio();
  if (state.mode === 'playing' && tryStartScan(state)) {
    showToast(state, `Scanning ${state.scan.target.name}…`, time);
  }
});
document.getElementById('launch-btn').addEventListener('click', () => {
  ensureAudio();
  restart();
});
document.getElementById('restart-btn-won').addEventListener('click', () => restart());
document.getElementById('restart-btn-lost').addEventListener('click', () => restart());
document.getElementById('resume-btn').addEventListener('click', () => {
  state.mode = 'playing';
  showOverlay('', state);
});
document.getElementById('mute-btn').addEventListener('click', () => {
  state.muted = toggleMute();
  document.getElementById('mute-btn').textContent = state.muted ? 'SOUND OFF' : 'SOUND ON';
});
window.addEventListener('pointerdown', () => ensureAudio(), { once: true });
window.addEventListener('keydown', () => ensureAudio(), { once: true });

window.requestAnimationFrame(frame);

/**
 * Scripted hooks for deterministic renders and play-testing: the scene presets above
 * set these states up in normal play; these helpers let a driver do the same.
 */
window.__game = {
  version: 'voidlight-survey-1.0',
  get state() {
    return state;
  },
  get mode() {
    return state.mode;
  },
  warpTo(x, y) {
    state.ship.x = x;
    state.ship.y = y;
    state.ship.vx = 0;
    state.ship.vy = 0;
  },
  completeScan() {
    if (!state.scan) {
      const near = nearestTarget(state.world, state.ship.x, state.ship.y, SCAN_RANGE);
      if (!near) return false;
      state.scan = { kind: near.kind, target: near.target, progress: 0 };
    }
    completeScan(state);
    state.scan = null;
    if (state.won && state.mode === 'playing') win();
    return true;
  },
  setResources(patch) {
    if (typeof patch.fuel === 'number') state.fuel = patch.fuel;
    if (typeof patch.hull === 'number') state.hull = patch.hull;
    if (typeof patch.salvage === 'number') state.salvage = patch.salvage;
    if (typeof patch.data === 'number') state.data = patch.data;
    if (typeof patch.clock === 'number') state.clock = patch.clock;
  },
  setMode(mode) {
    if (mode === 'playing' || mode === 'paused' || mode === 'menu' || mode === 'won' || mode === 'lost') {
      state.mode = mode;
      showOverlay(mode === 'playing' ? '' : mode, state);
    }
  },
  formatTime,
};
