// HUD and discovery log: the DOM half of the interface. Bars for fuel and
// hull, figures for credits and cores, the sector objective, and a log that
// records every planet charted and core recovered.

function el(id) {
  return document.getElementById(id);
}

export function createHud() {
  return {
    fuelBar: el("fuel-bar"),
    fuelText: el("fuel-text"),
    hullBar: el("hull-bar"),
    hullText: el("hull-text"),
    credits: el("credits"),
    cores: el("cores"),
    sector: el("sector"),
    objective: el("objective"),
    log: el("log"),
    hint: el("hint"),
  };
}

function setBar(bar, value, max) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  bar.style.width = pct.toFixed(1) + "%";
  bar.classList.toggle("low", pct < 25);
}

export function updateHud(hud, state) {
  const { ship, world, scanned, required } = state;
  setBar(hud.fuelBar, ship.fuel, ship.maxFuel);
  hud.fuelText.textContent = `Fuel ${Math.ceil(ship.fuel)} / ${ship.maxFuel}`;
  setBar(hud.hullBar, ship.hull, ship.maxHull);
  hud.hullText.textContent = `Hull ${Math.ceil(ship.hull)} / ${ship.maxHull}`;
  hud.credits.textContent = `Credits ${ship.credits}`;
  hud.cores.textContent = `Data cores ${ship.coresCollected}`;
  hud.sector.textContent = world.def.name;

  if (world.gate.active) {
    hud.objective.textContent = world.index === 2
      ? "Objective: reach the Home Beacon to complete the chart."
      : "Objective: enter the Jump Gate to refit and jump onward.";
  } else {
    hud.objective.textContent =
      `Objective: chart ${required} planets (${scanned}/${required}) to open the gate.`;
  }
}

export function logEvent(hud, text) {
  const li = document.createElement("li");
  li.textContent = text;
  hud.log.prepend(li);
  while (hud.log.children.length > 9) {
    hud.log.removeChild(hud.log.lastChild);
  }
}

export function clearLog(hud) {
  hud.log.innerHTML = "";
}

export function setHint(hud, text) {
  hud.hint.textContent = text;
}
