// All canvas drawing: the parallax starfield, nebulae, the eight worlds (each painted
// its own way), anomalies, asteroids, the ship with its engine flame, the scan ring,
// discovery sparks and the edge arrows that point at the next unsurveyed world.

import { PALETTE, VIEW, WORLD } from './config.js';

/** Camera top-left, clamped to the region, with a shake offset while the hull rattles. */
export function cameraFor(state) {
  const x = Math.max(0, Math.min(WORLD.width - VIEW.width, state.ship.x - VIEW.width / 2));
  const y = Math.max(0, Math.min(WORLD.height - VIEW.height, state.ship.y - VIEW.height / 2));
  let shakeX = 0;
  let shakeY = 0;
  if (state.shake > 0) {
    shakeX = (Math.random() - 0.5) * state.shake * 18;
    shakeY = (Math.random() - 0.5) * state.shake * 18;
  }
  return { x: x + shakeX, y: y + shakeY };
}

function wrap(value, size) {
  return ((value % size) + size) % size;
}

/** Draw one frame of the world. `time` is seconds since boot, for twinkle and pulses. */
export function draw(ctx, state, time) {
  const cam = cameraFor(state);
  state.camera = cam;
  ctx.fillStyle = PALETTE.space;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawNebulae(ctx, state, cam);
  drawStars(ctx, state, cam, time);
  drawWorldBorder(ctx, cam);
  for (const planet of state.world.planets) drawPlanet(ctx, planet, cam, time);
  for (const anomaly of state.world.anomalies) drawAnomaly(ctx, anomaly, cam, time);
  for (const rock of state.world.asteroids) drawAsteroid(ctx, rock, cam);
  drawScanHint(ctx, state, cam, time);
  drawParticles(ctx, state, cam);
  drawShip(ctx, state, cam, time);
  drawScanRing(ctx, state, cam, time);
  drawEdgeArrows(ctx, state, cam);
}

function drawNebulae(ctx, state, cam) {
  for (const nebula of state.world.nebulae) {
    const x = nebula.x - cam.x;
    const y = nebula.y - cam.y;
    if (x < -nebula.radius || x > VIEW.width + nebula.radius) continue;
    if (y < -nebula.radius || y > VIEW.height + nebula.radius) continue;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, nebula.radius);
    gradient.addColorStop(0, nebula.colour);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, nebula.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, state, cam, time) {
  for (const star of state.world.stars) {
    const factor = 0.25 + star.layer * 0.3;
    const x = wrap(star.x - cam.x * factor, VIEW.width + 40) - 20;
    const y = wrap(star.y - cam.y * factor, VIEW.height + 40) - 20;
    const alpha = 0.45 + 0.35 * Math.sin(time * 1.5 + star.twinkle);
    ctx.globalAlpha = Math.max(0.1, Math.min(1, alpha));
    ctx.fillStyle = star.layer === 2 ? '#cfe0ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWorldBorder(ctx, cam) {
  ctx.strokeStyle = 'rgba(120, 150, 200, 0.25)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.strokeRect(-cam.x, -cam.y, WORLD.width, WORLD.height);
  ctx.setLineDash([]);
}

function circleGradient(ctx, x, y, radius, stops) {
  const gradient = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.35, radius * 0.1, x, y, radius);
  for (const [offset, colour] of stops) gradient.addColorStop(offset, colour);
  return gradient;
}

function drawPlanet(ctx, planet, cam, time) {
  const x = planet.x - cam.x;
  const y = planet.y - cam.y;
  const r = planet.radius;
  if (x < -r - 80 || x > VIEW.width + r + 80 || y < -r - 80 || y > VIEW.height + r + 80) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (planet.kind === 'lava') {
    ctx.fillStyle = circleGradient(ctx, x, y, r, [[0, '#ff7a3c'], [0.6, '#c22e12'], [1, '#4a0d05']]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(x + Math.sin(i * 2.3) * r * 0.4, y + Math.cos(i * 1.7) * r * 0.4, r * (0.25 + i * 0.09), i * 1.2, i * 1.2 + 2.4);
      ctx.stroke();
    }
  } else if (planet.kind === 'ocean') {
    ctx.fillStyle = circleGradient(ctx, x, y, r, [[0, '#3fa7e8'], [0.6, '#1465b8'], [1, '#0a2f5e']]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(x, y + (i - 1.5) * r * 0.35, r * 0.8, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.82, r * 0.45, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.kind === 'jungle') {
    ctx.fillStyle = circleGradient(ctx, x, y, r, [[0, '#5ec46a'], [0.6, '#227a33'], [1, '#0d3d18']]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(10, 60, 20, 0.55)';
    for (let i = 0; i < 9; i += 1) {
      ctx.beginPath();
      ctx.arc(x + Math.sin(i * 3.1) * r * 0.6, y + Math.cos(i * 2.2) * r * 0.6, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(190, 255, 170, 0.35)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(x + Math.sin(i * 1.9 + 2) * r * 0.5, y + Math.cos(i * 2.7) * r * 0.5, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planet.kind === 'desert') {
    ctx.fillStyle = circleGradient(ctx, x, y, r, [[0, '#e8b06a'], [0.6, '#b06a2e'], [1, '#5e2f12']]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeStyle = 'rgba(90, 40, 10, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(x, y + (i - 1.5) * r * 0.4, r * 0.9, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  } else if (planet.kind === 'ice') {
    ctx.fillStyle = circleGradient(ctx, x, y, r, [[0, '#eaf6ff'], [0.6, '#8fc3e8'], [1, '#3d6f9e']]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + Math.sin(i * 2.7) * r * 0.7, y + Math.cos(i * 1.3) * r * 0.7);
      ctx.lineTo(x + Math.sin(i * 2.7 + 1) * r * 0.9, y + Math.cos(i * 1.3 + 1) * r * 0.9);
      ctx.stroke();
    }
  } else if (planet.kind === 'asteroid') {
    ctx.fillStyle = circleGradient(ctx, x, y, r, [[0, '#9aa0a8'], [0.6, '#5c6169'], [1, '#2c2f34']]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(20, 22, 26, 0.6)';
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.arc(x + Math.sin(i * 2.9) * r * 0.55, y + Math.cos(i * 1.8) * r * 0.55, r * (0.12 + (i % 3) * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planet.kind === 'gas') {
    ctx.fillStyle = '#c9a35a';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    const bands = ['#e8c87e', '#b98a3e', '#f0dc9e', '#8a5f24', '#e0b96a', '#a67c33'];
    for (let i = 0; i < bands.length; i += 1) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(x - r, y - r + (i * r * 2) / bands.length, r * 2, (r * 2) / bands.length);
    }
    ctx.fillStyle = 'rgba(255, 240, 200, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.3, y + r * 0.25, r * 0.22, r * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.kind === 'station') {
    ctx.fillStyle = circleGradient(ctx, x, y, r, [[0, '#d7dee8'], [0.6, '#7d8aa0'], [1, '#39445a']]);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#20293a';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = (Math.sin(time * 3) > 0) ? '#ff6b5e' : '#7a2a24';
    ctx.beginPath();
    ctx.arc(x + r * 0.7, y - r * 0.7, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Lit rim on the sun side.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI * 0.9, Math.PI * 1.7);
  ctx.stroke();
  if (planet.kind === 'gas') {
    ctx.strokeStyle = 'rgba(232, 200, 126, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.45, r * 0.32, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The name and status only when the world's centre is on screen, so a planet
  // sliding off an edge never writes over the HUD.
  if (x < 0 || x > VIEW.width || y < 0 || y > VIEW.height) return;
  ctx.fillStyle = '#e8eef7';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name, x, y + r + 20);
  ctx.fillStyle = '#93a3bd';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(planet.surveyed ? 'SURVEYED' : planet.resource, x, y + r + 37);
  if (planet.surveyed) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawAnomaly(ctx, anomaly, cam, time) {
  const x = anomaly.x - cam.x;
  const y = anomaly.y - cam.y;
  if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) return;
  if (anomaly.found) {
    ctx.globalAlpha = 0.35;
  }
  if (anomaly.kind === 'derelict') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.fillStyle = '#5a5148';
    ctx.fillRect(-26, -8, 52, 16);
    ctx.fillStyle = '#3a352f';
    ctx.fillRect(-8, -16, 16, 8);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(14, -4, 6, 8);
    ctx.restore();
  } else if (anomaly.kind === 'signal') {
    const pulse = (time % 1.6) / 1.6;
    ctx.strokeStyle = `rgba(125, 249, 216, ${1 - pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 8 + pulse * 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7df9d8';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (anomaly.kind === 'comet') {
    const tail = ctx.createLinearGradient(x, y, x - 90, y + 40);
    tail.addColorStop(0, 'rgba(180, 220, 255, 0.8)');
    tail.addColorStop(1, 'rgba(180, 220, 255, 0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 90, y + 28);
    ctx.lineTo(x - 90, y + 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dfeeff';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = anomaly.found ? '#93a3bd' : '#7df9d8';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(anomaly.found ? `${anomaly.name} — logged` : `? ${anomaly.name}`, x, y + 34);
}

function drawAsteroid(ctx, rock, cam) {
  const x = rock.x - cam.x;
  const y = rock.y - cam.y;
  if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rock.angle);
  ctx.fillStyle = '#6d7278';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const radius = rock.radius * (0.8 + 0.2 * Math.sin(rock.seed + i * 2.4));
    if (i === 0) ctx.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    else ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(30, 32, 36, 0.7)';
  ctx.beginPath();
  ctx.arc(rock.radius * 0.2, rock.radius * 0.1, rock.radius * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScanHint(ctx, state, cam, time) {
  if (!state.target || state.scan) return;
  const target = state.target.target;
  const x = target.x - cam.x;
  const y = target.y - cam.y;
  ctx.strokeStyle = 'rgba(125, 249, 216, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(x, y, target.radius + 180, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.strokeStyle = `rgba(255, 209, 102, ${pulse})`;
  ctx.lineWidth = 2;
  const s = target.radius + 12;
  ctx.beginPath();
  ctx.moveTo(x - s, y - s + 12); ctx.lineTo(x - s, y - s); ctx.lineTo(x - s + 12, y - s);
  ctx.moveTo(x + s - 12, y - s); ctx.lineTo(x + s, y - s); ctx.lineTo(x + s, y - s + 12);
  ctx.moveTo(x + s, y + s - 12); ctx.lineTo(x + s, y + s); ctx.lineTo(x + s - 12, y + s);
  ctx.moveTo(x - s + 12, y + s); ctx.lineTo(x - s, y + s); ctx.lineTo(x - s, y + s - 12);
  ctx.stroke();
}

function drawParticles(ctx, state, cam) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, state, cam, time) {
  const ship = state.ship;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  if (ship.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const flicker = 14 + Math.sin(time * 40) * 5;
    const flame = ctx.createLinearGradient(0, 12, 0, 12 + flicker + 14);
    flame.addColorStop(0, '#ffd166');
    flame.addColorStop(0.5, '#ff7a3c');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + flicker + 14);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfe8f5';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 12);
  ctx.lineTo(4, 8);
  ctx.lineTo(-4, 8);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath();
  ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff6b5e';
  ctx.fillRect(-11, 8, 4, 5);
  ctx.fillRect(7, 8, 4, 5);
  ctx.restore();
  ctx.fillStyle = '#e8eef7';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SS LUMEN', x, y + 30);
}

function drawScanRing(ctx, state, cam, time) {
  if (!state.scan) return;
  const target = state.scan.target;
  const x = target.x - cam.x;
  const y = target.y - cam.y;
  const progress = state.scan.progress;
  const radius = target.radius + 26 + progress * 30;
  ctx.strokeStyle = 'rgba(125, 249, 216, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125, 249, 216, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.arc(x, y, radius + 10, time, time + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#7df9d8';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${target.name.toUpperCase()} ${Math.floor(progress * 100)}%`, x, y - radius - 16);
}

function drawEdgeArrows(ctx, state, cam) {
  if (state.mode !== 'playing') return;
  const ship = state.ship;
  let nearest = null;
  let nearestDistance = Infinity;
  for (const planet of state.world.planets) {
    if (planet.surveyed) continue;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d < nearestDistance) {
      nearestDistance = d;
      nearest = planet;
    }
  }
  if (!nearest) return;
  const sx = nearest.x - cam.x;
  const sy = nearest.y - cam.y;
  if (sx > 0 && sx < VIEW.width && sy > 0 && sy < VIEW.height) return;
  const cx = Math.max(30, Math.min(VIEW.width - 30, sx));
  const cy = Math.max(30, Math.min(VIEW.height - 30, sy));
  const angle = Math.atan2(sy - cy, sx - cx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(255, 209, 102, 0.9)';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(nearest.name, cx, cy + 26);
}
