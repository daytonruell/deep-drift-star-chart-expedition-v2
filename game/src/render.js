// Canvas rendering: the star chart itself. A camera follows the ship over a
// world larger than the screen; planets read as places (gradient bodies,
// rings, name plates), the scan shows as a progress ring, and the minimap
// keeps the whole sector in view.

import { WORLD_W, WORLD_H } from "./config.js";
import { clamp } from "./random.js";

export function cameraFor(ship, viewW, viewH) {
  return {
    x: clamp(ship.x - viewW / 2, 0, Math.max(0, WORLD_W - viewW)),
    y: clamp(ship.y - viewH / 2, 0, Math.max(0, WORLD_H - viewH)),
  };
}

function drawNebulas(ctx, world, cam, time) {
  for (const n of world.nebulas) {
    const x = n.x - cam.x;
    const y = n.y - cam.y;
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    g.addColorStop(0, `hsla(${n.hue}, 70%, 45%, 0.20)`);
    g.addColorStop(1, `hsla(${n.hue}, 70%, 45%, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  void time;
}

function drawStars(ctx, world, cam, time) {
  for (const s of world.stars) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (x < -4 || y < -4 || x > 2000 || y > 1400) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + s.tw);
    ctx.fillStyle = `rgba(220, 232, 255, ${0.35 + 0.5 * tw})`;
    ctx.fillRect(x, y, s.s, s.s);
  }
}

function drawPlanet(ctx, p, cam, isTarget) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;

  if (p.ring) {
    ctx.strokeStyle = `hsla(${p.hue}, 45%, 75%, 0.55)`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, p.r * 1.55, p.r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  const g = ctx.createRadialGradient(x - p.r * 0.35, y - p.r * 0.35, p.r * 0.1, x, y, p.r);
  g.addColorStop(0, `hsl(${p.hue}, 65%, 72%)`);
  g.addColorStop(0.55, `hsl(${p.hue}, 55%, 48%)`);
  g.addColorStop(1, `hsl(${p.hue}, 60%, 24%)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, p.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, p.r, 0, Math.PI * 2);
  ctx.stroke();

  if (p.scanned) {
    ctx.strokeStyle = "rgba(120, 255, 170, 0.9)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, p.r + 9, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.scanProgress > 0) {
    ctx.strokeStyle = "rgba(255, 220, 120, 0.95)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, p.r + 12, -Math.PI / 2, -Math.PI / 2 + p.scanProgress * Math.PI * 2);
    ctx.stroke();
  }

  if (isTarget && !p.scanned) {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, p.r + 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.font = "600 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(6, 10, 20, 0.55)";
  const label = p.scanned ? `${p.name} ✓` : p.name;
  const w = ctx.measureText(label).width + 12;
  ctx.fillRect(x - w / 2, y + p.r + 8, w, 18);
  ctx.fillStyle = "#e8f1ff";
  ctx.fillText(label, x, y + p.r + 21);
}

function drawCore(ctx, c, cam, time) {
  if (c.taken) return;
  const x = c.x - cam.x;
  const y = c.y - cam.y + Math.sin(time * 2 + c.spin) * 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 1.2 + c.spin);
  ctx.fillStyle = "#ffd75e";
  ctx.strokeStyle = "#fff3c4";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawAsteroid(ctx, a, cam) {
  const x = a.x - cam.x;
  const y = a.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a.rot);
  ctx.fillStyle = "#8a7f72";
  ctx.strokeStyle = "#c9bda9";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const n = a.verts.length;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const r = a.r * a.verts[i];
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGate(ctx, gate, cam, time, isFinal) {
  const x = gate.x - cam.x;
  const y = gate.y - cam.y;
  const active = gate.active;
  ctx.strokeStyle = active ? "#7CFFB2" : "rgba(160,170,190,0.6)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, gate.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, gate.r * 0.62, time * 0.8, time * 0.8 + Math.PI * 1.4);
  ctx.stroke();
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = active ? "#baffd6" : "#aeb9cc";
  ctx.fillText(isFinal ? "HOME BEACON" : active ? "JUMP GATE — OPEN" : "JUMP GATE — LOCKED", x, y + gate.r + 20);
}

function drawShip(ctx, ship, cam, time) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);

  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 4;
    ctx.fillStyle = "rgba(255, 170, 60, 0.9)";
    ctx.beginPath();
    ctx.moveTo(-14, 5);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-14, -5);
    ctx.closePath();
    ctx.fill();
  }

  const blink = ship.invuln > 0 && Math.floor(time * 10) % 2 === 0;
  ctx.fillStyle = blink ? "#ffffff" : "#dfe9ff";
  ctx.strokeStyle = "#5f7fb8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-10, 11);
  ctx.lineTo(-15, 5);
  ctx.lineTo(-15, -5);
  ctx.lineTo(-10, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffb84d";
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, view, state) {
  const { world, ship, time, scanTarget, waypoint } = state;
  const cam = cameraFor(ship, view.width, view.height);
  const shakeX = ship.shake > 0 ? (Math.random() - 0.5) * 10 * ship.shake : 0;
  const shakeY = ship.shake > 0 ? (Math.random() - 0.5) * 10 * ship.shake : 0;
  cam.x += shakeX;
  cam.y += shakeY;

  ctx.fillStyle = "#050912";
  ctx.fillRect(0, 0, view.width, view.height);

  drawNebulas(ctx, world, cam, time);
  drawStars(ctx, world, cam, time);

  // Chart grid, faint, so distances read at a glance.
  ctx.strokeStyle = "rgba(90, 130, 200, 0.10)";
  ctx.lineWidth = 1;
  const step = 260;
  const ox = -((cam.x % step) + step) % step;
  const oy = -((cam.y % step) + step) % step;
  ctx.beginPath();
  for (let gx = ox; gx < view.width; gx += step) { ctx.moveTo(gx, 0); ctx.lineTo(gx, view.height); }
  for (let gy = oy; gy < view.height; gy += step) { ctx.moveTo(0, gy); ctx.lineTo(view.width, gy); }
  ctx.stroke();

  if (waypoint) {
    const wx = waypoint.x - cam.x;
    const wy = waypoint.y - cam.y;
    ctx.strokeStyle = "rgba(255, 215, 94, 0.55)";
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#ffd75e";
    ctx.beginPath();
    ctx.arc(wx, wy, 9, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawGate(ctx, world.gate, cam, time, world.index === 2);
  for (const p of world.planets) drawPlanet(ctx, p, cam, p === scanTarget);
  for (const c of world.cores) drawCore(ctx, c, cam, time);
  for (const a of world.asteroids) drawAsteroid(ctx, a, cam);
  drawShip(ctx, ship, cam, time);

  return cam;
}

export function drawMinimap(ctx, world, ship, mods) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  ctx.fillStyle = "#081020";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(120,160,230,0.35)";
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

  for (const p of world.planets) {
    if (!p.scanned && !mods.nav) continue;
    ctx.fillStyle = p.scanned ? "#7CFFB2" : "#ffd75e";
    ctx.beginPath();
    ctx.arc(p.x * sx, p.y * sy, p.scanned ? 3 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const c of world.cores) {
    if (c.taken) continue;
    ctx.fillStyle = "#ffd75e";
    ctx.fillRect(c.x * sx - 1.5, c.y * sy - 1.5, 3, 3);
  }
  ctx.strokeStyle = world.gate.active ? "#7CFFB2" : "#8fa3c4";
  ctx.beginPath();
  ctx.arc(world.gate.x * sx, world.gate.y * sy, 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(ship.x * sx, ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.strokeRect(
    (ship.x - 480) * sx, (ship.y - 300) * sy, 960 * sx, 600 * sy,
  );
}
