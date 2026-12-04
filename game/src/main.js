// Deep Drift — Star Chart Expedition: game loop and state machine.
// Title → explore three sectors (scan planets, recover data cores, dodge
// drifting asteroids, mind fuel and hull) → refit between sectors →
// victory at the Home Beacon, or defeat adrift. ?seed= fixes the chart;
// ?shot=title|explore|scan|refit stages a deterministic screenshot scene.

import {
  SECTORS, UPGRADES, SCAN_SECONDS, SCAN_RANGE_PAD,
  CORE_FUEL, CORE_CREDITS, PLANET_CREDITS, ASTEROID_DAMAGE,
} from "./config.js";
import { makeRng, shuffle, dist, clamp } from "./random.js";
import { generateSector, stepAsteroids, scannedCount, nearestPlanet } from "./world.js";
import { createShip, resetShipForSector, stepShip, damageShip } from "./ship.js";
import { createInput, clearKeys } from "./input.js";
import { drawWorld, drawMinimap, cameraFor } from "./render.js";
import { createHud, updateHud, logEvent, clearLog, setHint } from "./hud.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const minimap = document.getElementById("minimap");
const miniCtx = minimap.getContext("2d");
const hud = createHud();
const input = createInput(canvas);

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get("seed") || "7", 10) || 7;
const shot = params.get("shot") || "";

let rng = makeRng(seed);
let mods = {};
let ship = null;
let world = null;
let mode = "title"; // title | play | refit | won | lost
let time = 0;
let scanTarget = null;
let waypoint = null;
let refitChoices = [];
let audioCtx = null;

function beep(freq, dur, type) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (err) {
    void err;
  }
}

function showOverlay(id) {
  for (const oid of ["overlay-title", "overlay-refit", "overlay-end"]) {
    document.getElementById(oid).classList.toggle("hidden", oid !== id);
  }
  if (!id) {
    for (const oid of ["overlay-title", "overlay-refit", "overlay-end"]) {
      document.getElementById(oid).classList.add("hidden");
    }
  }
}

function startExpedition() {
  rng = makeRng(seed);
  mods = {};
  ship = createShip({ x: 240, y: 850 });
  clearLog(hud);
  loadSector(0);
  mode = "play";
  showOverlay(null);
  logEvent(hud, "Expedition launched. Chart the Reach, surveyor.");
  beep(520, 0.15, "triangle");
}

function loadSector(index) {
  world = generateSector(rng, SECTORS[index], index);
  resetShipForSector(ship, world.start);
  waypoint = null;
  scanTarget = null;
  logEvent(hud, `Entered ${world.def.name}.`);
}

function applyUpgrade(up) {
  mods[up.id] = true;
  if (up.id === "tank") {
    ship.maxFuel += 40;
    ship.fuel = ship.maxFuel;
  } else if (up.id === "plating") {
    ship.maxHull += 30;
    ship.hull = clamp(ship.hull + 40, 0, ship.maxHull);
  }
  logEvent(hud, `Refit installed: ${up.name}.`);
}

function openRefit() {
  mode = "refit";
  clearKeys(input);
  const pool = UPGRADES.filter((u) => !mods[u.id]);
  refitChoices = shuffle(rng, pool).slice(0, 3);
  const box = document.getElementById("refit-choices");
  box.innerHTML = "";
  refitChoices.forEach((up, i) => {
    const btn = document.createElement("button");
    btn.className = "refit-btn";
    btn.innerHTML = `<strong>${i + 1}. ${up.name}</strong><span>${up.desc}</span>`;
    btn.addEventListener("click", () => chooseRefit(i));
    box.appendChild(btn);
  });
  showOverlay("overlay-refit");
  beep(660, 0.2, "triangle");
}

function chooseRefit(i) {
  const up = refitChoices[i];
  if (!up) return;
  applyUpgrade(up);
  const next = world.index + 1;
  loadSector(next);
  mode = "play";
  showOverlay(null);
}

function endGame(won, reason) {
  mode = won ? "won" : "lost";
  clearKeys(input);
  const title = document.getElementById("end-title");
  const body = document.getElementById("end-body");
  title.textContent = won ? "Chart Complete — Victory" : "Expedition Lost";
  body.textContent =
    `${reason} Final tally: ${ship.credits} credits, ${ship.coresCollected} data cores, ` +
    `hull ${Math.ceil(ship.hull)}, fuel ${Math.ceil(ship.fuel)}.`;
  showOverlay("overlay-end");
  beep(won ? 880 : 180, 0.35, won ? "triangle" : "sawtooth");
}

function update(dt) {
  time += dt;
  if (!world || !ship) return;

  stepAsteroids(world, dt);
  for (const c of world.cores) c.spin += dt * 0.6;

  if (mode !== "play") return;

  const speed = stepShip(ship, input, dt, mods);

  // Waypoint from a fresh mouse click, converted through the camera.
  if (input.waypoint && input.waypoint.fresh) {
    const cam = cameraFor(ship, canvas.width, canvas.height);
    waypoint = { x: input.waypoint.screenX + cam.x, y: input.waypoint.screenY + cam.y };
    input.waypoint.fresh = false;
  }
  if (waypoint && dist(ship.x, ship.y, waypoint.x, waypoint.y) < 26) waypoint = null;

  // Scanning: hold E beside an uncharted planet.
  const near = nearestPlanet(world, ship.x, ship.y);
  scanTarget = null;
  if (near.planet && !near.planet.scanned && near.distance < near.planet.r + SCAN_RANGE_PAD) {
    scanTarget = near.planet;
    if (input.scan) {
      const rate = dt / (SCAN_SECONDS * (mods.scanner ? 0.6 : 1));
      near.planet.scanProgress = clamp(near.planet.scanProgress + rate, 0, 1);
      if (near.planet.scanProgress >= 1) {
        near.planet.scanned = true;
        ship.credits += PLANET_CREDITS;
        if (mods.recycler) ship.fuel = clamp(ship.fuel + 12, 0, ship.maxFuel);
        logEvent(hud, `Charted ${near.planet.name} (${near.planet.kind}): ${near.planet.note}. +${PLANET_CREDITS} credits.`);
        beep(740, 0.18, "sine");
        if (scannedCount(world) >= world.def.requiredScans && !world.gate.active) {
          world.gate.active = true;
          logEvent(hud, world.index === 2 ? "Home Beacon lit. Bring the chart home." : "Jump Gate open. Fly through to refit.");
          beep(980, 0.25, "triangle");
        }
      }
    }
  }
  for (const p of world.planets) {
    if (p !== scanTarget && !p.scanned && p.scanProgress > 0) {
      p.scanProgress = Math.max(0, p.scanProgress - dt * 0.25);
    }
  }

  // Data cores.
  for (const c of world.cores) {
    if (c.taken) continue;
    if (dist(ship.x, ship.y, c.x, c.y) < ship.radius + 14) {
      c.taken = true;
      ship.coresCollected += 1;
      const pay = Math.round(CORE_CREDITS * (mods.scoop ? 1.5 : 1));
      ship.credits += pay;
      ship.fuel = clamp(ship.fuel + CORE_FUEL, 0, ship.maxFuel);
      logEvent(hud, `Data core recovered: +${pay} credits, +${CORE_FUEL} fuel.`);
      beep(880, 0.12, "square");
    }
  }

  // Asteroid collisions.
  for (const a of world.asteroids) {
    if (dist(ship.x, ship.y, a.x, a.y) < ship.radius + a.r * 0.8) {
      if (damageShip(ship, ASTEROID_DAMAGE, mods)) {
        logEvent(hud, `Asteroid strike! Hull at ${Math.ceil(ship.hull)}.`);
        beep(140, 0.2, "sawtooth");
        const dx = ship.x - a.x;
        const dy = ship.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        ship.vx += (dx / d) * 130;
        ship.vy += (dy / d) * 130;
      }
    }
  }

  // Gate / beacon.
  if (world.gate.active && dist(ship.x, ship.y, world.gate.x, world.gate.y) < world.gate.r) {
    if (world.index === 2) {
      endGame(true, "You reached the Home Beacon with a complete star chart.");
      return;
    }
    openRefit();
    return;
  }

  // Defeat conditions.
  if (ship.hull <= 0) {
    endGame(false, "Hull breached by drifting rock. The chart goes down with the ship.");
    return;
  }
  if (ship.fuel <= 0 && speed < 6) {
    endGame(false, "Out of fuel and adrift between stars. No core, no rescue.");
    return;
  }

  // Context hint.
  if (scanTarget) {
    setHint(hud, input.scan ? `Scanning ${scanTarget.name}… hold position.` : `Hold E to scan ${scanTarget.name}.`);
  } else if (ship.fuel < 20) {
    setHint(hud, "Fuel low — recover a data core (gold diamond) to refuel.");
  } else if (world.gate.active) {
    setHint(hud, "Gate open — fly into the green ring.");
  } else {
    setHint(hud, "WASD / arrows to fly · hold E near a planet to scan · click to set a waypoint.");
  }
}

function render() {
  if (!world || !ship) return;
  drawWorld(ctx, canvas, { world, ship, time, scanTarget, waypoint });
  drawMinimap(miniCtx, world, ship, mods);
  updateHud(hud, {
    ship,
    world,
    scanned: scannedCount(world),
    required: world.def.requiredScans,
  });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

// --- Screenshot staging (?shot=...): deterministic scenes for the dossier.
function stageShot(name) {
  startExpedition();
  if (name === "title") {
    mode = "title";
    showOverlay("overlay-title");
    return;
  }
  if (name === "explore") {
    // Mid-chart, between the charted planet and the next target, so the
    // frame holds ship, planets, cores and rock at once.
    ship.x = (world.planets[0].x + world.planets[1].x) / 2 - 130;
    ship.y = (world.planets[0].y + world.planets[1].y) / 2 + 150;
    ship.vx = 60;
    ship.vy = -20;
    ship.credits = 145;
    ship.coresCollected = 3;
    ship.fuel = 68;
    ship.hull = 88;
    const p0 = world.planets[0];
    p0.scanned = true;
    p0.scanProgress = 1;
    logEvent(hud, `Charted ${p0.name} (${p0.kind}): ${p0.note}. +${PLANET_CREDITS} credits.`);
    logEvent(hud, `Data core recovered: +${CORE_CREDITS} credits, +${CORE_FUEL} fuel.`);
    waypoint = { x: world.planets[1].x, y: world.planets[1].y };
    return;
  }
  if (name === "scan") {
    const p = world.planets[1] || world.planets[0];
    ship.x = p.x - p.r - 55;
    ship.y = p.y + 30;
    p.scanProgress = 0.35;
    scanTarget = p;
    input.scan = true;
    ship.credits = 85;
    ship.coresCollected = 2;
    ship.fuel = 74;
    const p0 = world.planets[0];
    p0.scanned = true;
    p0.scanProgress = 1;
    logEvent(hud, `Charted ${p0.name} (${p0.kind}): ${p0.note}. +${PLANET_CREDITS} credits.`);
    setHint(hud, `Scanning ${p.name}… hold position.`);
    return;
  }
  if (name === "refit") {
    ship.credits = 265;
    ship.coresCollected = 5;
    ship.fuel = 41;
    ship.hull = 76;
    for (let i = 0; i < world.def.requiredScans; i++) {
      world.planets[i].scanned = true;
      world.planets[i].scanProgress = 1;
      logEvent(hud, `Charted ${world.planets[i].name} (${world.planets[i].kind}): ${world.planets[i].note}.`);
    }
    world.gate.active = true;
    openRefit();
    return;
  }
  mode = "title";
  showOverlay("overlay-title");
}

document.getElementById("btn-start").addEventListener("click", startExpedition);
document.getElementById("btn-restart").addEventListener("click", startExpedition);
window.addEventListener("keydown", (e) => {
  if (mode === "refit" && (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3")) {
    chooseRefit(Number(e.code.slice(-1)) - 1);
  }
  if ((mode === "title" || mode === "won" || mode === "lost") && e.code === "Enter") {
    startExpedition();
  }
});

// Boot: show a live chart behind the title so first paint is the game itself.
ship = createShip({ x: 240, y: 850 });
world = generateSector(rng, SECTORS[0], 0);
resetShipForSector(ship, world.start);
if (shot) {
  stageShot(shot);
} else {
  mode = "title";
  showOverlay("overlay-title");
  logEvent(hud, "Awaiting launch. Press Start Expedition.");
}
requestAnimationFrame(frame);
