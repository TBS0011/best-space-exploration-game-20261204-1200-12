// VOIDLIGHT SURVEY — every tuning number, colour and world definition in one place.
// The playfield is a fixed 1280x720 logical view into a 2400x1600 charted region; the
// renderer scales it to the window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Default survey seed; ?seed= in the URL overrides it. */
export const DEFAULT_SEED = 20261204;

/** How far past a world's edge a scan can start, in pixels. */
export const SCAN_RANGE = 180;
/** Seconds a scan takes to complete. */
export const SCAN_SECONDS = 2.5;

export const SHIP = {
  accel: 360,
  maxSpeed: 400,
  drag: 0.35,
  radius: 14,
  /** Fuel burned per second while thrusting. */
  thrustFuel: 2.2,
};

export const FUEL_MAX = 100;
export const HULL_MAX = 100;
/** Hull lost on one asteroid strike. */
export const ASTEROID_DAMAGE = 8;
/** Fuel per second regained while docked in range of Haven. */
export const REFUEL_RATE = 30;
/** Distance from Haven's centre inside which refuelling runs. */
export const REFUEL_RANGE = 220;

export const ASTEROID_COUNT = 26;

/** Score: each surveyed world, each salvage credit, and a bonus for a fast finish. */
export const SCORE = { perWorld: 1000, perSalvage: 10, timeBonus: 5, timeBonusCap: 600 };

/**
 * The eight worlds of the Kestrel Reach. Positions are fixed by hand so every route is a
 * decision; only the starfield, asteroids and nebulae are seeded. `yield` is the resource
 * a completed scan banks; Haven refuels instead of being scanned for resources.
 */
export const WORLDS = [
  { id: 'haven', name: 'Haven', kind: 'station', x: 1200, y: 800, radius: 46, resource: 'Fuel', yield: 0,
    blurb: 'Home station. Dock close to refuel the tanks.' },
  { id: 'ember', name: 'Ember', kind: 'lava', x: 320, y: 320, radius: 58, resource: 'Ore', yield: 120,
    blurb: 'A lava world, its crust split by rivers of fire.' },
  { id: 'tide', name: 'Tide', kind: 'ocean', x: 2050, y: 330, radius: 64, resource: 'Biomass', yield: 140,
    blurb: 'An endless ocean under a thin, bright sky.' },
  { id: 'verdant', name: 'Verdant', kind: 'jungle', x: 560, y: 1280, radius: 60, resource: 'Biomass', yield: 130,
    blurb: 'Jungle canopy from pole to pole, thick with life.' },
  { id: 'rust', name: 'Rust', kind: 'desert', x: 1900, y: 1230, radius: 52, resource: 'Ore', yield: 110,
    blurb: 'Red dunes and the bones of an old riverbed.' },
  { id: 'frost', name: 'Frost', kind: 'ice', x: 1200, y: 220, radius: 48, resource: 'Ice', yield: 100,
    blurb: 'A frozen world, its seas locked under blue ice.' },
  { id: 'hollow', name: 'Hollow', kind: 'asteroid', x: 300, y: 950, radius: 40, resource: 'Relics', yield: 150,
    blurb: 'A hollowed rock, mined out long before we came.' },
  { id: 'gilt', name: 'Gilt', kind: 'gas', x: 1250, y: 1450, radius: 78, resource: 'Helium-3', yield: 160,
    blurb: 'A banded gas giant, heavy with Helium-3.' },
];

/** Bonus finds scattered off the main route; each one pays salvage when scanned. */
export const ANOMALIES = [
  { id: 'derelict', name: 'Derelict Freighter', kind: 'derelict', x: 900, y: 520, radius: 26, salvage: 150,
    blurb: 'A silent freighter, holds still sealed. Salvage aboard.' },
  { id: 'signal', name: 'Signal Source', kind: 'signal', x: 1750, y: 620, radius: 22, salvage: 180,
    blurb: 'A repeating signal, too regular to be natural.' },
  { id: 'comet', name: 'Comet K-77', kind: 'comet', x: 700, y: 950, radius: 24, salvage: 120,
    blurb: 'A bright comet, rich in frozen volatiles.' },
];

export const PALETTE = {
  space: '#05070f',
  panel: 'rgba(8, 14, 28, 0.82)',
  panelBorder: '#2a3a55',
  text: '#e8eef7',
  muted: '#93a3bd',
  accent: '#ffd166',
  fuel: '#4fc3f7',
  hull: '#7ddc8a',
  danger: '#ff6b5e',
  scan: '#7df9d8',
  log: '#b8c7de',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
