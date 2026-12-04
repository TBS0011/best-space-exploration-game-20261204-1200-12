// The charted region: a seeded starfield, nebulae and drifting asteroids, plus the
// hand-placed worlds and anomalies from config. Only the seeded decoration is random;
// the worlds never move, so every route a player learns stays true.

import { ANOMALIES, ASTEROID_COUNT, WORLD, WORLDS } from './config.js';
import { mulberry32, range } from './random.js';

/** Build a fresh region for `seed`. Returns the decorative field and the survey state. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    for (let i = 0; i < 130; i += 1) {
      stars.push({
        x: range(rng, 0, WORLD.width),
        y: range(rng, 0, WORLD.height),
        size: range(rng, 0.6, 1.6 + layer * 0.5),
        twinkle: range(rng, 0, Math.PI * 2),
        layer,
      });
    }
  }
  const nebulae = [];
  const nebulaColours = ['rgba(90, 60, 160, 0.20)', 'rgba(30, 110, 140, 0.18)', 'rgba(160, 60, 90, 0.16)', 'rgba(60, 120, 70, 0.14)'];
  for (let i = 0; i < 9; i += 1) {
    nebulae.push({
      x: range(rng, 150, WORLD.width - 150),
      y: range(rng, 150, WORLD.height - 150),
      radius: range(rng, 180, 420),
      colour: nebulaColours[i % nebulaColours.length],
    });
  }
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i += 1) {
    let x = 0;
    let y = 0;
    let clear = false;
    while (!clear) {
      x = range(rng, 60, WORLD.width - 60);
      y = range(rng, 60, WORLD.height - 60);
      clear = WORLDS.every((w) => Math.hypot(w.x - x, w.y - y) > w.radius + 90);
    }
    asteroids.push({
      x,
      y,
      radius: range(rng, 12, 24),
      angle: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.4, 0.4),
      vx: range(rng, -6, 6),
      vy: range(rng, -6, 6),
      seed: range(rng, 0, 100),
    });
  }
  return {
    seed,
    stars,
    nebulae,
    asteroids,
    planets: WORLDS.map((w) => ({ ...w, surveyed: false })),
    anomalies: ANOMALIES.map((a) => ({ ...a, found: false })),
  };
}

/** The nearest unscanned planet or anomaly to (x, y), or null when none is near. */
export function nearestTarget(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const planet of world.planets) {
    if (planet.surveyed) continue;
    const d = Math.hypot(planet.x - x, planet.y - y) - planet.radius;
    if (d < bestDistance) {
      bestDistance = d;
      best = { kind: 'planet', target: planet, distance: d };
    }
  }
  for (const anomaly of world.anomalies) {
    if (anomaly.found) continue;
    const d = Math.hypot(anomaly.x - x, anomaly.y - y) - anomaly.radius;
    if (d < bestDistance) {
      bestDistance = d;
      best = { kind: 'anomaly', target: anomaly, distance: d };
    }
  }
  return best;
}

/** The nearest surveyable body of any kind to (x, y), scanned or not. */
export function nearestBody(world, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const planet of world.planets) {
    const d = Math.hypot(planet.x - x, planet.y - y) - planet.radius;
    if (d < bestDistance) {
      bestDistance = d;
      best = { kind: 'planet', target: planet, distance: d };
    }
  }
  for (const anomaly of world.anomalies) {
    const d = Math.hypot(anomaly.x - x, anomaly.y - y) - anomaly.radius;
    if (d < bestDistance) {
      bestDistance = d;
      best = { kind: 'anomaly', target: anomaly, distance: d };
    }
  }
  return best;
}

/** Drift the asteroids and spin them; call once per step. */
export function stepWorld(world, dt) {
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < -40) rock.x = WORLD.width + 40;
    if (rock.x > WORLD.width + 40) rock.x = -40;
    if (rock.y < -40) rock.y = WORLD.height + 40;
    if (rock.y > WORLD.height + 40) rock.y = -40;
  }
}
