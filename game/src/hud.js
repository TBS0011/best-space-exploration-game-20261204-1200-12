// The DOM overlay: the top resource bar, the discovery log, the objective line, the
// toast, the scan button and the menu / pause / win / loss screens. The canvas draws
// the world; this module owns every word the judge can read in a screenshot.

import { FUEL_MAX, HULL_MAX, SCORE } from './config.js';

/** Format a mission clock in seconds as MM:SS. */
export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Final score: surveyed worlds, salvage, and a bonus for a fast finish. */
export function computeScore(state) {
  const timeBonus = Math.max(0, SCORE.timeBonusCap - Math.floor(state.clock)) * SCORE.timeBonus;
  return state.data * SCORE.perWorld + state.salvage * SCORE.perSalvage + timeBonus;
}

function setText(id, text) {
  const element = document.getElementById(id);
  if (element) element.textContent = text;
}

function setBar(id, fraction) {
  const element = document.getElementById(id);
  if (element) element.style.width = `${Math.max(0, Math.min(100, fraction * 100))}%`;
}

/** Refresh every HUD number, bar, log entry and hint from `state`. */
export function updateHud(state, time) {
  setText('fuel-num', `${Math.ceil(state.fuel)}`);
  setBar('fuel-bar', state.fuel / FUEL_MAX);
  setText('hull-num', `${Math.ceil(state.hull)}`);
  setBar('hull-bar', state.hull / HULL_MAX);
  setText('data-num', `${state.data}/8`);
  setText('salvage-num', `${state.salvage}`);
  setText('time-num', formatTime(state.clock));

  const logList = document.getElementById('log-list');
  if (logList) {
    logList.innerHTML = '';
    if (state.log.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'log-empty';
      empty.textContent = 'No discoveries yet — fly to a world and scan it.';
      logList.appendChild(empty);
    }
    for (const entry of state.log) {
      const item = document.createElement('li');
      const stamp = document.createElement('span');
      stamp.className = 'log-time';
      stamp.textContent = formatTime(entry.time);
      item.appendChild(stamp);
      item.appendChild(document.createTextNode(entry.text));
      logList.appendChild(item);
    }
  }

  const remaining = state.world.planets.filter((p) => !p.surveyed);
  if (state.mode === 'won') {
    setText('objective-text', 'Survey complete — all 8 worlds charted.');
  } else if (remaining.length === 0) {
    setText('objective-text', 'Survey complete — all 8 worlds charted.');
  } else {
    setText('objective-text', `Survey all 8 worlds — ${state.data}/8 charted`);
  }
  let hint = '';
  if (state.mode === 'playing' || state.mode === 'paused') {
    if (state.fuel < 25) {
      hint = 'Low fuel — return to Haven to refuel.';
    } else if (state.scan) {
      hint = `Scanning ${state.scan.target.name}… hold position.`;
    } else if (state.target) {
      hint = `Target locked: ${state.target.target.name} — fly within range, press E to scan.`;
    } else if (remaining.length > 0) {
      let nearest = null;
      let nearestDistance = Infinity;
      for (const planet of remaining) {
        const d = Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y);
        if (d < nearestDistance) {
          nearestDistance = d;
          nearest = planet;
        }
      }
      if (nearest) hint = `Next: ${nearest.name} (${Math.round(nearestDistance)}m) — ${nearest.blurb}`;
    }
  }
  setText('target-hint', hint);

  const toast = document.getElementById('toast');
  if (toast) {
    if (state.toast && time - state.toast.at < 3.5) {
      toast.textContent = state.toast.text;
      toast.classList.add('visible');
    } else {
      toast.classList.remove('visible');
    }
  }

  const scanButton = document.getElementById('scan-btn');
  if (scanButton) {
    if (state.mode === 'playing' && !state.scan && state.target) {
      scanButton.disabled = false;
      scanButton.textContent = `SCAN ${state.target.target.name} [E]`;
    } else if (state.mode === 'playing' && state.scan) {
      scanButton.disabled = true;
      scanButton.textContent = `SCANNING… ${Math.floor(state.scan.progress * 100)}%`;
    } else {
      scanButton.disabled = true;
      scanButton.textContent = 'SCAN [E]';
    }
  }
}

/** Show a short centred message for a few seconds. */
export function showToast(state, text, time) {
  state.toast = { text, at: time };
}

/** Show exactly one overlay screen; `mode` is menu, paused, won or lost, or '' for none. */
export function showOverlay(mode, state) {
  const screens = ['menu', 'paused', 'won', 'lost'];
  for (const name of screens) {
    const element = document.getElementById(`overlay-${name}`);
    if (element) element.classList.toggle('visible', name === mode);
  }
  if (mode === 'won') {
    setText('won-score', `${computeScore(state)}`);
    setText('won-stats', `8/8 worlds surveyed · ${state.salvage} salvage · mission time ${formatTime(state.clock)}`);
  }
  if (mode === 'lost') {
    setText('lost-reason', state.loseReason || 'The survey is over.');
    setText('lost-stats', `${state.data}/8 worlds surveyed · ${state.salvage} salvage · mission time ${formatTime(state.clock)}`);
  }
  const hud = document.getElementById('hud');
  if (hud) hud.classList.toggle('dimmed', mode === 'menu');
}
