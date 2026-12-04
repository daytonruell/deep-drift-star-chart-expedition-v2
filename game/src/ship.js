// The survey ship: thrust, drift, fuel burn and hull. Movement is Newtonian
// with a touch of drag, so a route is a decision: burn fuel to hurry, or
// coast and let the asteroids drift past.

import { WORLD_W, WORLD_H, START_FUEL, START_HULL } from "./config.js";
import { clamp } from "./random.js";

export function createShip(start) {
  return {
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: 16,
    fuel: START_FUEL,
    maxFuel: START_FUEL,
    hull: START_HULL,
    maxHull: START_HULL,
    credits: 0,
    coresCollected: 0,
    thrusting: false,
    invuln: 0,
    shake: 0,
  };
}

export function resetShipForSector(ship, start) {
  ship.x = start.x;
  ship.y = start.y;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = 0;
  ship.invuln = 1;
}

export function stepShip(ship, input, dt, mods) {
  const thrustPower = 260 * (mods.thruster ? 1.25 : 1);
  const burnRate = 6.5 * (mods.thruster ? 0.8 : 1);

  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;

  const wantThrust = (ax !== 0 || ay !== 0) && ship.fuel > 0;
  ship.thrusting = wantThrust;

  if (wantThrust) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * thrustPower * dt;
    ship.vy += (ay / len) * thrustPower * dt;
    ship.fuel = Math.max(0, ship.fuel - burnRate * dt);
  }

  // Gentle drag so the ship settles instead of drifting forever.
  const drag = Math.pow(0.35, dt);
  ship.vx *= drag;
  ship.vy *= drag;

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Soft world bounds: bounce off the chart edge.
  if (ship.x < ship.radius) { ship.x = ship.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - ship.radius) { ship.x = WORLD_W - ship.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < ship.radius) { ship.y = ship.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - ship.radius) { ship.y = WORLD_H - ship.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 12) {
    const target = Math.atan2(ship.vy, ship.vx);
    let diff = target - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += diff * Math.min(1, dt * 6);
  }

  if (ship.invuln > 0) ship.invuln -= dt;
  if (ship.shake > 0) ship.shake = Math.max(0, ship.shake - dt * 2.2);

  return speed;
}

export function damageShip(ship, amount, mods) {
  if (ship.invuln > 0) return false;
  const dealt = mods.deflector ? amount / 2 : amount;
  ship.hull = clamp(ship.hull - dealt, 0, ship.maxHull);
  ship.invuln = 1.1;
  ship.shake = 1;
  return true;
}
