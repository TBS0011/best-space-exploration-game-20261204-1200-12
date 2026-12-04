// The survey ship SS Lumen: thrust with drift and inertia, a soft speed cap, asteroid
// strikes that cost hull, and refuelling while docked close to Haven.

import { ASTEROID_DAMAGE, FUEL_MAX, HULL_MAX, REFUEL_RANGE, REFUEL_RATE, SHIP, WORLD } from './config.js';

/** A fresh ship, parked beside Haven with full tanks. */
export function createShip() {
  return {
    x: 1200,
    y: 660,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    invulnerable: 0,
  };
}

/**
 * Step the ship one fixed step. `thrust` is a unit vector (or zero). Returns an event
 * string: 'asteroid' when a rock was struck, 'refuel' while tanks are filling, or ''.
 * Mutates `ship` and the fuel/hull numbers on `state`.
 */
export function stepShip(state, thrust, dt) {
  const ship = state.ship;
  ship.thrusting = thrust.x !== 0 || thrust.y !== 0;
  if (ship.thrusting && state.fuel > 0) {
    ship.vx += thrust.x * SHIP.accel * dt;
    ship.vy += thrust.y * SHIP.accel * dt;
    state.fuel = Math.max(0, state.fuel - SHIP.thrustFuel * dt);
    ship.angle = Math.atan2(thrust.y, thrust.x);
  }
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const margin = 30;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - margin) { ship.x = WORLD.width - margin; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - margin) { ship.y = WORLD.height - margin; ship.vy = -Math.abs(ship.vy) * 0.5; }
  if (ship.invulnerable > 0) ship.invulnerable -= dt;

  let event = '';
  const haven = state.world.planets.find((p) => p.id === 'haven');
  const havenDistance = Math.hypot(haven.x - ship.x, haven.y - ship.y);
  if (havenDistance < REFUEL_RANGE + haven.radius && state.fuel < FUEL_MAX) {
    state.fuel = Math.min(FUEL_MAX, state.fuel + REFUEL_RATE * dt);
    event = 'refuel';
  }
  if (ship.invulnerable <= 0) {
    for (const rock of state.world.asteroids) {
      const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
      if (d < rock.radius + SHIP.radius) {
        state.hull = Math.max(0, state.hull - ASTEROID_DAMAGE);
        state.shake = 0.5;
        ship.invulnerable = 1.2;
        const push = Math.hypot(ship.vx, ship.vy) + 120;
        const away = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        ship.vx = Math.cos(away) * push;
        ship.vy = Math.sin(away) * push;
        event = 'asteroid';
        break;
      }
    }
  }
  return event;
}

/** True when the ship is out of fuel or its hull is gone. */
export function isWrecked(state) {
  return state.fuel <= 0 || state.hull <= 0;
}
