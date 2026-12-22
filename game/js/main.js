// TILTYARD main: input, the race loop, HUD, menu and podium.
// Keyboard drives, mouse aims the item button and picks cups; steering
// is also the tilt, which is the whole game.

import { CUPS, TRACKS, ITEMS, CONTROLS } from './data.js';
import {
  createRace, stepRace, playerKart, standings, cupPoints,
  autopilotInput, pointAt,
} from './logic.js';
import { drawBoard, standingsLines } from './render.js';
import * as sfx from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('board');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

let race = null;
let cupIndex = 0;
let trackIndexInCup = 0;
let cupTotals = {};
let paused = false;
let banner = '';
let bannerUntil = 0;
let lastCount = 4;
const keys = new Set();
let useQueued = false;

function fmtTime(t) {
  if (t == null) return '—';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function currentTrackId() {
  return CUPS[cupIndex].tracks[trackIndexInCup];
}

function startRace() {
  race = createRace({ trackId: currentTrackId(), cupIndex, seed: seed + trackIndexInCup * 131 });
  paused = false;
  lastCount = 4;
  banner = '';
  $('overlay').className = '';
  $('overlay').innerHTML = '';
  $('race-line').textContent =
    `${race.track.def.name} · ${race.cup.name} · ${race.laps} laps · race ${trackIndexInCup + 1} of ${race.cup.tracks.length}`;
  draw();
  updateHud();
}

function showMenu() {
  race = createRace({ trackId: 'grand-tiltyard', cupIndex: 3, seed });
  race.phase = 'menu';
  race.tilt.x = 0.55;
  stageDemoField(race);
  const overlay = $('overlay');
  overlay.className = 'show';
  overlay.innerHTML = `
    <div class="panel">
      <h2>Choose your cup</h2>
      <p class="lede">Eight karts on a wooden table. Your steering tips the table.</p>
      <p>Steer left and the whole circuit tips left: every kart — and every
      brass ball, crate and oil slick anyone has dropped — slides downhill.
      Climb against your own tilt and you crawl. Drop with it and you fly.</p>
      <div class="cup-grid">
        ${CUPS.map((cup, i) => `
          <button type="button" class="cup-card${i === cupIndex ? ' chosen' : ''}" data-cup="${i}">
            <strong>${cup.name}</strong>
            <span>${cup.tracks.map((id) => TRACKS.find((t) => t.id === id).name).join(' · ')}</span>
          </button>`).join('')}
      </div>
      <button type="button" class="cta" id="start-btn">Tip the table — race</button>
      <p>3 laps · 8 karts · 12 items · W A S D or arrows · Space uses your item</p>
    </div>`;
  overlay.querySelectorAll('.cup-card').forEach((card) => {
    card.addEventListener('click', () => {
      cupIndex = Number(card.dataset.cup);
      trackIndexInCup = 0;
      cupTotals = {};
      sfx.ensureAudio();
      showMenu();
    });
  });
  $('start-btn').addEventListener('click', () => {
    sfx.ensureAudio();
    trackIndexInCup = 0;
    cupTotals = {};
    startRace();
  });
  draw();
  updateHud();
}

// A lively field for the menu backdrop and staged screenshots: karts
// spread along the first straight with items loose on the board.
function stageDemoField(r, opts = {}) {
  const lap = opts.lap ?? 2;
  // Running order for the staged frame; progress follows it exactly so
  // the HUD, the rail and the picture all tell the same story.
  const order = opts.order ?? [2, 4, 0, 1, 5, 3, 6, 7];
  order.forEach((kartId, place) => {
    const kart = r.karts[kartId];
    const along = (opts.along ?? 0.10) * r.track.length - place * 58;
    const p = pointAt(r.track.pts, r.track.cum, along);
    const side = ((place % 3) - 1) * r.track.def.width * 0.24;
    kart.x = p.x + p.nx * side;
    kart.y = p.y + p.ny * side;
    kart.angle = Math.atan2(p.ty, p.tx);
    kart.vx = p.tx * 210; kart.vy = p.ty * 210;
    kart.progress = (lap - 1) * r.track.length + along;
    kart.lap = lap;
    kart.place = place + 1;
    kart.trackIndex = p.index;
  });
  const me = playerKart(r);
  me.heldItem = 'brass-ball';
  r.time = opts.time ?? 74.6;
  const ahead = pointAt(r.track.pts, r.track.cum, (opts.along ?? 0.10) * r.track.length + 130);
  const behind = pointAt(r.track.pts, r.track.cum, (opts.along ?? 0.10) * r.track.length - 470);
  r.loose = [
    { id: 'brass-ball', name: 'Brass Ball', glyph: '●', x: ahead.x + ahead.nx * 20, y: ahead.y + ahead.ny * 20, vx: 170, vy: 70, owner: 2, age: 2, life: 30 },
    { id: 'crate', name: 'Crate', glyph: '▦', x: behind.x - behind.nx * 24, y: behind.y - behind.ny * 24, vx: 70, vy: 50, owner: 4, age: 2, life: 30 },
    { id: 'oil-slick', name: 'Oil Slick', glyph: '◍', x: ahead.x - ahead.nx * 34, y: ahead.y - ahead.ny * 34, vx: 40, vy: 30, owner: 1, age: 2, life: 22 },
  ];
}

function showPodium() {
  const points = cupPoints(race);
  for (const kart of race.karts) cupTotals[kart.id] = (cupTotals[kart.id] || 0) + points[kart.id];
  const lastRace = trackIndexInCup >= race.cup.tracks.length - 1;
  const rows = standingsLines(race).map((line) => {
    const kart = race.karts.find((k) => k.name === line.name);
    return `<tr class="${line.isPlayer ? 'you' : ''}">
      <td>${line.place}</td>
      <td><span class="swatch" style="background:${line.colour}"></span>${line.driver}</td>
      <td>${fmtTime(line.finishTime)}</td>
      <td>+${points[kart.id]}</td>
      <td>${cupTotals[kart.id]}</td></tr>`;
  }).join('');
  const me = playerKart(race);
  const verdict = me.place === 1 ? 'First across the line — the table was yours.'
    : me.place <= 3 ? 'On the podium. The Gazette approves.'
    : 'The table beat you this time. Tip it harder.';
  const overlay = $('overlay');
  overlay.className = 'show';
  overlay.innerHTML = `
    <div class="panel">
      <h2>${lastRace ? `${race.cup.name} — final standings` : 'Race result'}</h2>
      <p class="lede">${verdict}</p>
      <table class="podium-table">
        <tr><th>Place</th><th>Driver</th><th>Time</th><th>Points</th><th>Cup total</th></tr>
        ${rows}
      </table>
      <button type="button" class="cta" id="next-btn">${lastRace ? 'Back to the cups' : 'Next race'}</button>
    </div>`;
  try {
    const saved = JSON.parse(localStorage.getItem('tiltyard-progress') || '{}');
    saved[race.cup.name] = Math.max(saved[race.cup.name] || 0, cupTotals[0]);
    localStorage.setItem('tiltyard-progress', JSON.stringify(saved));
  } catch { /* private mode: progress simply is not kept */ }
  $('next-btn').addEventListener('click', () => {
    if (lastRace) { showMenu(); return; }
    trackIndexInCup += 1;
    startRace();
  });
}

function readInput() {
  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  const up = keys.has('w') || keys.has('arrowup');
  const down = keys.has('s') || keys.has('arrowdown');
  const input = {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    throttle: (up ? 1 : 0) - (down ? 1 : 0),
    drift: keys.has('shift'),
    useItem: useQueued,
  };
  useQueued = false;
  return input;
}

function handleEvents() {
  for (const e of race.events) {
    if (e.type === 'go') { banner = 'GO — tip the table!'; bannerUntil = performance.now() + 1600; sfx.countSound(true); }
    if (e.type === 'pickup' && e.kart === 0) sfx.pickupSound();
    if (e.type === 'use' && e.kart === 0) sfx.useSound();
    if (e.type === 'hit' && e.kart === 0) { sfx.hitSound(); banner = 'Spun out!'; bannerUntil = performance.now() + 1200; }
    if (e.type === 'lap' && e.kart === 0) {
      sfx.lapSound();
      banner = e.lap > race.laps ? 'Finish!' : `Lap ${e.lap} of ${race.laps}`;
      bannerUntil = performance.now() + 1500;
    }
    if (e.type === 'finish' && e.kart === 0) {
      sfx.fanfareSound();
      banner = `You finished ${e.place}${['st', 'nd', 'rd'][e.place - 1] || 'th'}!`;
      bannerUntil = performance.now() + 2600;
    }
  }
}

function updateHud() {
  if (!race) return;
  const me = playerKart(race);
  $('hud-lap').textContent = `${Math.min(me.lap, race.laps)}/${race.laps}`;
  $('hud-pos').textContent = `${me.place}/8`;
  $('hud-time').textContent = fmtTime(race.time);
  const needle = $('tilt-needle');
  needle.style.left = `calc(${50 + race.tilt.x * 46}% - 6px)`;
  const mag = Math.abs(race.tilt.x);
  $('tilt-read').textContent = mag < 0.12
    ? 'Level table. Steer to tip it.'
    : `Tipped ${race.tilt.x > 0 ? 'right' : 'left'} ${Math.round(mag * 100)}% — everything slides ${race.tilt.x > 0 ? 'right' : 'left'}.`;
  const item = ITEMS.find((i) => i.id === me.heldItem);
  $('item-glyph').textContent = item ? item.glyph : '?';
  $('item-name').textContent = item ? item.name : 'Nothing yet';
  $('item-blurb').textContent = item ? item.blurb : 'Drive through a brass item box.';
  $('standings').innerHTML = standingsLines(race).map((line) => `
    <li class="${line.isPlayer ? 'you' : ''}">
      <span class="place">${line.place}.</span>
      <span class="swatch" style="background:${line.colour}"></span>
      <span>${line.name}</span>
      <span class="lap-note">${line.finished ? fmtTime(line.finishTime) : `lap ${line.lap}`}</span>
    </li>`).join('');
}

function draw() {
  if (!race) return;
  drawBoard(ctx, race, {
    countdown: race.phase === 'countdown' ? race.countdown : null,
    banner: performance.now() < bannerUntil ? banner : '',
  });
}

let lastTs = 0;
let accumulator = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!race || shot) return;
  const dt = Math.min(0.1, (ts - lastTs) / 1000 || 0);
  lastTs = ts;
  if (paused || race.phase === 'menu' || race.phase === 'podium') { draw(); return; }
  accumulator += dt;
  const step = 1 / 60;
  while (accumulator >= step) {
    accumulator -= step;
    if (race.phase === 'countdown') {
      const before = Math.ceil(race.countdown);
      stepRace(race, readInput(), step);
      const after = Math.ceil(race.countdown);
      if (after !== before && after > 0) sfx.countSound(false);
    } else {
      stepRace(race, readInput(), step);
    }
    handleEvents();
    if (race.phase === 'finished') { race.phase = 'podium'; showPodium(); break; }
    if (playerKart(race).finished && race.phase === 'racing') {
      // Let the field stream home briefly, then call it.
      race._finishTimer = (race._finishTimer || 0) + step;
      if (race._finishTimer > 6) {
        for (const kart of race.karts) {
          if (!kart.finished) { kart.finished = true; kart.finishTime = race.time + (8 - kart.place); race.finishOrder.push(kart.id); }
        }
        race.phase = 'podium';
        showPodium();
        break;
      }
    }
  }
  const me = playerKart(race);
  sfx.engineSound(Math.min(1, Math.hypot(me.vx, me.vy) / 340), race.phase === 'racing');
  draw();
  updateHud();
}

// ---- input ----------------------------------------------------------

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  keys.add(key === ' ' ? 'space' : key);
  sfx.ensureAudio();
  if (key === ' ' || key === 'e') useQueued = true;
  if (key === 'p') paused = !paused;
  if (key === 'r' && race && race.phase !== 'menu') startRace();
  if (key === 'm') sfx.setMuted(!sfx.isMuted());
});
window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  keys.delete(key === ' ' ? 'space' : key);
});
canvas.addEventListener('pointerdown', () => { sfx.ensureAudio(); useQueued = true; });
$('use-item').addEventListener('click', () => { sfx.ensureAudio(); useQueued = true; });
// Pause/restart/mute live on P/R/M; the mouse drives cups and items.
$('controls').innerHTML = CONTROLS.map(([k, v]) => `<li><b>${k}</b> — ${v}</li>`).join('');

// ---- staged screenshots (real renders of the real game state) -------

function stageShot(name) {
  if (name === 'grid') {
    race = createRace({ trackId: 'gazette-oval', cupIndex: 0, seed });
    race.phase = 'countdown';
    race.countdown = 2.4;
    race.tilt.x = 0.18;
    banner = '';
    draw();
  } else if (name === 'chaos') {
    race = createRace({ trackId: 'figure-eight', cupIndex: 1, seed });
    race.phase = 'racing';
    race.tilt.x = -0.85;
    race.tilt.y = 0.3;
    stageDemoField(race, { lap: 3, along: 0.3, time: 96.2 });
    race.karts[2].spin = 0.8;
    race.karts[5].boost = 1.5;
    playerKart(race).heldItem = 'gust-fan';
    banner = 'Lap 3 of 3';
    bannerUntil = performance.now() + 60000;
    draw();
  } else if (name === 'podium') {
    race = createRace({ trackId: 'grand-tiltyard', cupIndex: 3, seed });
    race.phase = 'podium';
    race.tilt.x = 0.3;
    stageDemoField(race, { lap: 3, along: 0.04, time: 112.4 });
    race.karts.forEach((kart, i) => {
      kart.finished = true;
      kart.finishTime = 104.2 + i * 1.7 + (i === 0 ? -2.4 : 0);
      kart.lap = 3;
    });
    race.finishOrder = standings(race).map((k) => k.id);
    standings(race).forEach((kart, i) => { kart.place = i + 1; });
    cupTotals = {};
    draw();
    showPodium();
  } else {
    // Cover: mid-race on the Grand Tiltyard, board tipped hard right,
    // eight karts at the finish straight, items loose and sliding.
    race = createRace({ trackId: 'grand-tiltyard', cupIndex: 3, seed });
    race.phase = 'racing';
    race.tilt.x = 0.92;
    race.tilt.y = 0.22;
    stageDemoField(race, { lap: 2, along: 0.10, time: 74.6 });
    banner = '';
    draw();
  }
  $('race-line').textContent =
    `${race.track.def.name} · ${race.cup.name} · ${race.laps} laps`;
  updateHud();
}

if (shot) {
  stageShot(shot);
} else {
  showMenu();
  requestAnimationFrame(frame);
}

// Playtest handle: lets the harness drive a real race headlessly.
window.__tiltyard = {
  get race() { return race; },
  startRace,
  showMenu,
  autopilotStep() {
    if (!race) return null;
    stepRace(race, autopilotInput(race), 1 / 60);
    handleEvents();
    draw();
    updateHud();
    return { phase: race.phase, time: race.time, place: playerKart(race).place, lap: playerKart(race).lap };
  },
};
