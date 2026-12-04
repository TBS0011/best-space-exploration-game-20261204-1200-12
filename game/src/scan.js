// Scanning: hold position near a world, run the 2.5-second scan ring, and log the
// discovery. A completed planet scan banks its resource and counts toward the survey;
// an anomaly pays salvage instead.

import { SCAN_RANGE, SCAN_SECONDS } from './config.js';
import { nearestTarget } from './world.js';

/** Begin a scan of the nearest unscanned body in range; returns false when none is. */
export function tryStartScan(state) {
  if (state.scan) return false;
  const near = nearestTarget(state.world, state.ship.x, state.ship.y, SCAN_RANGE);
  if (!near) return false;
  state.scan = { kind: near.kind, target: near.target, progress: 0 };
  state.target = near;
  return true;
}

/**
 * Advance the active scan one step. Returns 'done' when it completes, 'broke' when the
 * ship drifted out of range, or '' while it is still running.
 */
export function stepScan(state, dt) {
  if (!state.scan) return '';
  const scan = state.scan;
  const d = Math.hypot(scan.target.x - state.ship.x, scan.target.y - state.ship.y)
    - scan.target.radius;
  if (d > SCAN_RANGE + 40) {
    state.scan = null;
    return 'broke';
  }
  scan.progress += dt / SCAN_SECONDS;
  if (scan.progress >= 1) {
    completeScan(state);
    state.scan = null;
    return 'done';
  }
  return '';
}

/** Apply a finished scan's rewards and log it. Called by stepScan and by the test hook. */
export function completeScan(state) {
  const scan = state.scan;
  if (!scan) return;
  const target = scan.target;
  if (scan.kind === 'planet') {
    target.surveyed = true;
    state.data += 1;
    if (target.id === 'haven') {
      addLog(state, `Surveyed ${target.name} — home station charted.`);
    } else {
      state.salvage += target.yield;
      addLog(state, `Surveyed ${target.name} — ${target.resource} charted (+${target.yield} salvage).`);
    }
  } else {
    target.found = true;
    state.salvage += target.salvage;
    addLog(state, `Anomaly logged: ${target.name} — salvage recovered (+${target.salvage}).`);
  }
  burstParticles(state, target.x, target.y);
  if (state.world.planets.filter((p) => p.surveyed).length >= 8) {
    state.won = true;
  }
}

/** Append a timestamped entry to the discovery log (newest last, capped at 12). */
export function addLog(state, text) {
  state.log.push({ time: state.clock, text });
  if (state.log.length > 12) state.log.shift();
}

/** A ring of golden sparks at a discovery, for the renderer to spend. */
export function burstParticles(state, x, y) {
  for (let i = 0; i < 26; i += 1) {
    const angle = (i / 26) * Math.PI * 2;
    const speed = 40 + ((i * 37) % 90);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.9,
      maxLife: 0.9,
      size: 2 + ((i * 13) % 3),
    });
  }
}

/** Fade and move the discovery particles; call once per step. */
export function stepParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}
