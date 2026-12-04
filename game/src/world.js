// Sector generation: planets worth reaching, data cores worth detouring
// for, drifting asteroids worth dodging, and the jump gate that ends a sector.

import { WORLD_W, WORLD_H, PLANET_NAMES, PLANET_TYPES } from "./config.js";
import { range, intRange, pick, shuffle, dist } from "./random.js";

const MARGIN = 220;

function farFromAll(x, y, points, minDist) {
  for (const p of points) {
    if (dist(x, y, p.x, p.y) < minDist) return false;
  }
  return true;
}

function placePoint(rng, taken, minDist) {
  for (let tries = 0; tries < 80; tries++) {
    const x = range(rng, MARGIN, WORLD_W - MARGIN);
    const y = range(rng, MARGIN, WORLD_H - MARGIN);
    if (farFromAll(x, y, taken, minDist)) return { x, y };
  }
  return { x: range(rng, MARGIN, WORLD_W - MARGIN), y: range(rng, MARGIN, WORLD_H - MARGIN) };
}

export function generateSector(rng, def, sectorIndex) {
  const start = { x: 240, y: WORLD_H / 2 };
  const taken = [start];

  const names = shuffle(rng, PLANET_NAMES);
  const planets = [];
  for (let i = 0; i < def.planets; i++) {
    const p = placePoint(rng, taken, 430);
    taken.push(p);
    const t = pick(rng, PLANET_TYPES);
    planets.push({
      x: p.x,
      y: p.y,
      r: range(rng, 46, 78),
      name: names[i % names.length],
      kind: t.kind,
      note: t.note,
      hue: (def.hue + intRange(rng, -50, 50) + 360) % 360,
      scanned: false,
      scanProgress: 0,
      ring: rng() < 0.3,
    });
  }

  const cores = [];
  for (let i = 0; i < def.cores; i++) {
    const p = placePoint(rng, taken, 200);
    cores.push({ x: p.x, y: p.y, taken: false, spin: range(rng, 0, Math.PI * 2) });
  }

  const asteroids = [];
  for (let i = 0; i < def.asteroids; i++) {
    const p = placePoint(rng, taken, 260);
    const speed = range(rng, 14, 42);
    const ang = range(rng, 0, Math.PI * 2);
    const verts = [];
    const n = intRange(rng, 7, 10);
    for (let v = 0; v < n; v++) verts.push(range(rng, 0.65, 1.1));
    asteroids.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      r: range(rng, 22, 44),
      rot: range(rng, 0, Math.PI * 2),
      vr: range(rng, -0.5, 0.5),
      verts,
    });
  }

  const gatePos = placePoint(rng, taken, 500);
  const gate = { x: gatePos.x, y: gatePos.y, r: 52, active: false };

  const stars = [];
  for (let i = 0; i < 260; i++) {
    stars.push({
      x: range(rng, 0, WORLD_W),
      y: range(rng, 0, WORLD_H),
      s: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
    });
  }

  const nebulas = [];
  for (let i = 0; i < 5; i++) {
    nebulas.push({
      x: range(rng, 0, WORLD_W),
      y: range(rng, 0, WORLD_H),
      r: range(rng, 260, 520),
      hue: (def.hue + intRange(rng, -30, 30) + 360) % 360,
    });
  }

  return { index: sectorIndex, def, start, planets, cores, asteroids, gate, stars, nebulas };
}

export function stepAsteroids(world, dt) {
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.vr * dt;
    if (a.x < -a.r) a.x = WORLD_W + a.r;
    if (a.x > WORLD_W + a.r) a.x = -a.r;
    if (a.y < -a.r) a.y = WORLD_H + a.r;
    if (a.y > WORLD_H + a.r) a.y = -a.r;
  }
}

export function scannedCount(world) {
  let n = 0;
  for (const p of world.planets) if (p.scanned) n++;
  return n;
}

export function nearestPlanet(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = dist(x, y, p.x, p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { planet: best, distance: bestD };
}
