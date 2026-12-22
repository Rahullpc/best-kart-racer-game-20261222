// TILTYARD logic: the tilt-table physics, lap counting, items and AI.
// Pure and DOM-free so the headless test can race whole cups in Node.
//
// The hook, as physics: steering tips the whole circuit. The board has
// a tilt vector; every kart and every loose item feels board gravity
// along it. Climb against the tilt and you crawl; drop with it and you
// fly — and so does the brass ball somebody dropped behind you.

import { RACERS, TRACKS, CUPS, ITEMS } from './data.js';

export const BOARD = { w: 960, h: 640 };
export const TILT_MAX = 1;          // full tip, either axis
export const BOARD_GRAVITY = 150;   // px/s^2 at full tilt, karts
export const ITEM_GRAVITY = 210;    // loose items roll harder than karts

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---- track geometry -------------------------------------------------

function loopPoints(kind, wobble) {
  const cx = BOARD.w / 2, cy = BOARD.h / 2, pts = [], N = 240;
  for (let i = 0; i < N; i++) {
    // Phase-shifted so index 0 (the finish line) sits on the bottom
    // straight, in full view, with the grid stretching behind it.
    const t = (i / N) * Math.PI * 2 + Math.PI / 2;
    let rx = 360, ry = 218;
    if (kind === 'hairpin') { rx = 372; ry = 205 + 46 * Math.sin(t); }
    if (kind === 'chicane') { ry = 218 + 52 * Math.sin(t * 4); }
    if (kind === 'spiral') { const k = 0.78 + 0.24 * Math.sin(t * 2); rx = 368 * k; ry = 226 * k; }
    if (kind === 'grand') { rx = 378; ry = 224 + 34 * Math.sin(t * 3); }
    let x = cx + Math.cos(t) * rx;
    let y = cy + Math.sin(t) * ry;
    if (kind === 'eight') {
      x = cx + Math.sin(t) * 386;
      y = cy + Math.sin(t) * Math.cos(t) * 430;
    }
    const bend = 1 + wobble * Math.sin(t * 3 + 1.3);
    pts.push({ x: cx + (x - cx) * bend, y: cy + (y - cy) * (2 - bend) * 0.5 + (y - cy) * 0.5 });
  }
  return pts;
}

export function buildTrack(trackId) {
  const def = TRACKS.find((t) => t.id === trackId) || TRACKS[0];
  const pts = loopPoints(def.kind, def.wobble);
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const length = cum[pts.length];
  // Item boxes: two rows of four, a quarter and three-quarters round.
  const boxes = [];
  for (const frac of [0.22, 0.48, 0.74]) {
    for (const side of [-0.26, 0.26]) {
      const p = pointAt(pts, cum, frac * length);
      boxes.push({ x: p.x + p.nx * side * def.width, y: p.y + p.ny * side * def.width, taken: 0 });
    }
  }
  return { def, pts, cum, length, boxes };
}

export function pointAt(pts, cum, dist) {
  const total = cum[pts.length];
  let d = ((dist % total) + total) % total;
  let lo = 0, hi = pts.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid + 1] < d) lo = mid + 1; else hi = mid; }
  const a = pts[lo % pts.length], b = pts[(lo + 1) % pts.length];
  const seg = Math.max(1, cum[lo + 1] - cum[lo]);
  const f = (d - cum[lo]) / seg;
  const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1;
  return { x: a.x + dx * f, y: a.y + dy * f, tx: dx / m, ty: dy / m, nx: -dy / m, ny: dx / m, index: lo };
}

function nearestOnTrack(track, x, y, hintIndex) {
  const { pts } = track, N = pts.length;
  let best = hintIndex, bestD = Infinity;
  for (let k = -30; k <= 60; k++) {
    const i = ((hintIndex + k) % N + N) % N;
    const d = (pts[i].x - x) ** 2 + (pts[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  const p = pts[best];
  return { index: best, dist: Math.sqrt(bestD), x: p.x, y: p.y };
}

// ---- race state -----------------------------------------------------

export function createRace({ trackId = 'gazette-oval', cupIndex = 0, seed = 1 } = {}) {
  const track = buildTrack(trackId);
  const cup = CUPS[cupIndex] || CUPS[0];
  const rng = makeRng(seed);
  const karts = RACERS.map((r, i) => {
    // Grid: two columns behind the finish line, slot 1 nearest it.
    // The player starts eighth and earns every place by tipping well.
    const slot = i === 0 ? 7 : i - 1;
    const row = Math.floor(slot / 2), col = slot % 2;
    const back = 46 + row * 52;
    const p = pointAt(track.pts, track.cum, track.length - back);
    const side = (col === 0 ? -1 : 1) * track.def.width * 0.24;
    return {
      id: i, name: r.name, driver: r.driver, colour: r.colour, trim: r.trim,
      isPlayer: i === 0,
      x: p.x + p.nx * side, y: p.y + p.ny * side,
      vx: 0, vy: 0, angle: Math.atan2(p.ty, p.tx),
      skill: r.skill * (i === 0 ? 1 : cup.aiSkill),
      lap: 1, progress: -back, trackIndex: p.index, halfSeen: false,
      heldItem: null, spin: 0, boost: 0, anchor: 0, magnet: 0, glue: 0,
      finished: false, finishTime: null, place: i + 1, offTrack: false,
      aiWobble: rng() * Math.PI * 2, itemTimer: 2 + rng() * 4,
    };
  });
  return {
    track, cup, cupIndex, seed, rng, karts,
    tilt: { x: 0, y: 0 }, mirror: 0,
    loose: [], time: 0, phase: 'countdown', countdown: 3.2,
    laps: track.def.laps, finishOrder: [], events: [],
  };
}

export function playerKart(race) { return race.karts[0]; }

export function standings(race) {
  return [...race.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

function grantItem(race, kart) {
  const order = standings(race);
  const place = order.indexOf(kart); // 0 = leading
  // Leaders get defence, tail-enders get the loud toys.
  const pool = place < 2
    ? ['crate', 'oil-slick', 'anchor', 'brass-ball', 'spring-pad', 'glue-pot']
    : place < 5
      ? ITEMS.map((i) => i.id)
      : ['kite-boost', 'gust-fan', 'bell', 'mirror-marble', 'magnet-marble', 'soap-bar', 'kite-boost'];
  kart.heldItem = pool[Math.floor(race.rng() * pool.length)];
  race.events.push({ type: 'pickup', kart: kart.id, item: kart.heldItem });
}

export function useItem(race, kart) {
  const id = kart.heldItem;
  if (!id || kart.finished) return null;
  kart.heldItem = null;
  const def = ITEMS.find((i) => i.id === id);
  const back = { x: kart.x - Math.cos(kart.angle) * 30, y: kart.y - Math.sin(kart.angle) * 30 };
  if (def.kind === 'loose') {
    race.loose.push({
      id, name: def.name, glyph: def.glyph, x: back.x, y: back.y,
      vx: -Math.cos(kart.angle) * 40, vy: -Math.sin(kart.angle) * 40,
      owner: kart.id, age: 0, life: id === 'oil-slick' || id === 'glue-pot' ? 22 : 30,
    });
  } else if (id === 'kite-boost') kart.boost = Math.max(kart.boost, 2.2);
  else if (id === 'magnet-marble') kart.magnet = 6;
  else if (id === 'anchor') kart.anchor = 6;
  else if (id === 'gust-fan') {
    for (const o of race.karts) {
      if (o === kart || o.anchor > 0) continue;
      const dx = o.x - kart.x, dy = o.y - kart.y, d = Math.hypot(dx, dy) || 1;
      if (d < 340) { o.vx += (dx / d) * 260; o.vy += (dy / d) * 260; }
    }
  } else if (id === 'bell') {
    for (const o of race.karts) {
      if (o === kart || o.anchor > 0) continue;
      if (Math.hypot(o.x - kart.x, o.y - kart.y) < 210) o.spin = Math.max(o.spin, 0.9);
    }
  } else if (id === 'mirror-marble') race.mirror = 5;
  race.events.push({ type: 'use', kart: kart.id, item: id });
  return id;
}

// ---- one physics step ----------------------------------------------
// input: {steer:-1..1, throttle:-1..1, drift:bool, useItem:bool}

function aiInput(race, kart, dt) {
  const look = 90 + Math.hypot(kart.vx, kart.vy) * 0.55;
  const target = pointAt(race.track.pts, race.track.cum, kart.progress + look);
  let tx = target.x, ty = target.y;
  // Steer around loose trouble sitting on the line.
  for (const item of race.loose) {
    const dx = item.x - kart.x, dy = item.y - kart.y;
    if (dx * dx + dy * dy < 130 * 130) { tx += -dy * 0.7; ty += dx * 0.7; }
  }
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  let diff = want - kart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  kart.itemTimer -= dt;
  const use = kart.heldItem && kart.itemTimer <= 0;
  if (use) kart.itemTimer = 3 + race.rng() * 5;
  return {
    steer: Math.max(-1, Math.min(1, diff * 2.4)),
    throttle: Math.abs(diff) > 1.15 ? 0.25 : 1,
    drift: Math.abs(diff) > 0.85,
    useItem: use,
  };
}

export function stepRace(race, input, dt) {
  race.events.length = 0;
  if (race.phase === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.phase = 'racing'; race.events.push({ type: 'go' }); }
    return race;
  }
  if (race.phase !== 'racing') return race;
  race.time += dt;
  if (race.mirror > 0) race.mirror -= dt;

  // Steering tips the circuit: the player's steer is the board's tilt.
  const steer = Math.max(-1, Math.min(1, input.steer || 0));
  const pitch = Math.max(-1, Math.min(1, (input.throttle || 0) * 0.35));
  const flip = race.mirror > 0 ? -1 : 1;
  race.tilt.x += (steer * flip - race.tilt.x) * Math.min(1, dt * 3.2);
  race.tilt.y += (pitch - race.tilt.y) * Math.min(1, dt * 3.2);
  const gx = race.tilt.x * BOARD_GRAVITY;
  const gy = race.tilt.y * BOARD_GRAVITY;

  if (input.useItem) useItem(race, playerKart(race));

  for (const kart of race.karts) {
    if (kart.finished) continue;
    const ctl = kart.isPlayer ? input : aiInput(race, kart, dt);
    if (!kart.isPlayer && ctl.useItem) useItem(race, kart);
    stepKart(race, kart, ctl, gx, gy, dt);
  }
  stepLoose(race, gx, gy, dt);
  collideKarts(race);
  updatePlaces(race);
  if (race.karts.every((k) => k.finished)) race.phase = 'finished';
  return race;
}

function stepKart(race, kart, ctl, gx, gy, dt) {
  const speed = Math.hypot(kart.vx, kart.vy);
  if (kart.spin > 0) {
    kart.spin -= dt;
    kart.angle += dt * 9;
    kart.vx *= Math.max(0, 1 - dt * 2.4);
    kart.vy *= Math.max(0, 1 - dt * 2.4);
  } else {
    const grip = ctl.drift ? 1.6 : 5.2;
    const turn = (ctl.steer || 0) * (ctl.drift ? 3.4 : 2.55) * Math.min(1, speed / 130 + 0.25);
    kart.angle += turn * dt * (kart.vx * Math.cos(kart.angle) + kart.vy * Math.sin(kart.angle) < -5 ? -1 : 1);
    const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
    // Split velocity into forward / sideways; sideways bleeds off by grip.
    const fwd = kart.vx * fx + kart.vy * fy;
    const side = -kart.vx * fy + kart.vy * fx;
    const keptSide = side * Math.max(0, 1 - grip * dt);
    kart.vx = fx * fwd - fy * keptSide;
    kart.vy = fy * fwd + fx * keptSide;
    const near = nearestOnTrack(race.track, kart.x, kart.y, kart.trackIndex);
    kart.offTrack = near.dist > race.track.def.width / 2;
    const topSpeed = (kart.boost > 0 ? 430 : 318) * kart.skill * (kart.offTrack ? 0.52 : 1);
    const engine = (ctl.throttle || 0) * (kart.boost > 0 ? 460 : 300) * kart.skill;
    if (kart.glue > 0) kart.glue -= dt;
    const dragK = kart.glue > 0 ? 3.2 : 0.55;
    kart.vx += (fx * engine - kart.vx * dragK) * dt;
    kart.vy += (fy * engine - kart.vy * dragK) * dt;
    const sp = Math.hypot(kart.vx, kart.vy);
    const cap = Math.max(topSpeed, sp - 260 * dt);
    if (sp > cap && ctl.throttle > 0) { kart.vx *= cap / sp; kart.vy *= cap / sp; }
  }
  if (kart.boost > 0) kart.boost -= dt;
  if (kart.anchor > 0) kart.anchor -= dt;
  if (kart.magnet > 0) {
    kart.magnet -= dt;
    for (const box of race.track.boxes) {
      if (!box.taken && !kart.heldItem && Math.hypot(box.x - kart.x, box.y - kart.y) < 150) {
        box.taken = 6; grantItem(race, kart);
      }
    }
  }
  // Board gravity: the whole point of the yard. Anchored karts shrug it off.
  const heavy = kart.anchor > 0 ? 0.15 : 1;
  kart.vx += gx * heavy * dt;
  kart.vy += gy * heavy * dt;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.x = Math.max(24, Math.min(BOARD.w - 24, kart.x));
  kart.y = Math.max(24, Math.min(BOARD.h - 24, kart.y));

  // Progress along the centreline, laps, and the finish.
  const near = nearestOnTrack(race.track, kart.x, kart.y, kart.trackIndex);
  const N = race.track.pts.length;
  let delta = near.index - kart.trackIndex;
  if (delta > N / 2) delta -= N;
  if (delta < -N / 2) delta += N;
  kart.trackIndex = near.index;
  const segLen = race.track.length / N;
  const before = kart.progress;
  kart.progress += delta * segLen;
  const lapLen = race.track.length;
  if (kart.progress > lapLen * 0.5) kart.halfSeen = true;
  const lapNow = Math.floor(kart.progress / lapLen) + 1;
  if (lapNow > kart.lap && kart.halfSeen) {
    kart.lap = lapNow;
    kart.halfSeen = false;
    race.events.push({ type: 'lap', kart: kart.id, lap: kart.lap });
  }
  if (!kart.finished && kart.progress >= lapLen * race.laps && before < lapLen * race.laps) {
    kart.finished = true;
    kart.finishTime = race.time;
    race.finishOrder.push(kart.id);
    race.events.push({ type: 'finish', kart: kart.id, place: race.finishOrder.length });
  }

  // Item boxes.
  for (const box of race.track.boxes) {
    if (box.taken > 0) { box.taken -= dt; continue; }
    if (!kart.heldItem && Math.hypot(box.x - kart.x, box.y - kart.y) < 30) {
      box.taken = 6;
      grantItem(race, kart);
    }
  }
}

function stepLoose(race, gx, gy, dt) {
  const scale = ITEM_GRAVITY / BOARD_GRAVITY;
  for (const item of race.loose) {
    item.age += dt;
    const roll = item.id === 'crate' ? 0.35 : item.id === 'oil-slick' || item.id === 'glue-pot' ? 0.5 : 1;
    item.vx += gx * scale * roll * dt;
    item.vy += gy * scale * roll * dt;
    const friction = item.id === 'soap-bar' ? 0.12 : 0.7;
    item.vx *= Math.max(0, 1 - friction * dt);
    item.vy *= Math.max(0, 1 - friction * dt);
    item.x += item.vx * dt;
    item.y += item.vy * dt;
    item.x = Math.max(18, Math.min(BOARD.w - 18, item.x));
    item.y = Math.max(18, Math.min(BOARD.h - 18, item.y));
    if (item.age < 0.8) continue; // grace for whoever dropped it
    for (const kart of race.karts) {
      if (kart.finished || Math.hypot(kart.x - item.x, kart.y - item.y) > 26) continue;
      hitLoose(race, kart, item);
    }
  }
  race.loose = race.loose.filter((i) => i.age < i.life && !i.spent);
}

function hitLoose(race, kart, item) {
  if (kart.anchor > 0 && item.id !== 'spring-pad') { item.spent = true; return; }
  if (item.id === 'brass-ball' || item.id === 'soap-bar') kart.spin = Math.max(kart.spin, 1.15);
  else if (item.id === 'oil-slick') kart.spin = Math.max(kart.spin, 0.95);
  else if (item.id === 'glue-pot') kart.glue = 3;
  else if (item.id === 'spring-pad') kart.boost = Math.max(kart.boost, 1.4);
  else if (item.id === 'crate') {
    kart.vx *= 0.35; kart.vy *= 0.35;
    item.vx += kart.vx * 0.4; item.vy += kart.vy * 0.4;
    return; // the crate survives to slide on
  }
  item.spent = true;
  race.events.push({ type: 'hit', kart: kart.id, item: item.id });
}

function collideKarts(race) {
  const ks = race.karts;
  for (let i = 0; i < ks.length; i++) {
    for (let j = i + 1; j < ks.length; j++) {
      const a = ks[i], b = ks[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < 34) {
        const push = ((34 - d) / d) * 0.5;
        a.x -= dx * push; a.y -= dy * push;
        b.x += dx * push; b.y += dy * push;
        const avx = a.vx, avy = a.vy;
        a.vx = b.vx * 0.7 + avx * 0.3; a.vy = b.vy * 0.7 + avy * 0.3;
        b.vx = avx * 0.7 + b.vx * 0.3; b.vy = avy * 0.7 + b.vy * 0.3;
      }
    }
  }
}

function updatePlaces(race) {
  standings(race).forEach((kart, i) => { kart.place = i + 1; });
}

// Cup points for a finished race, by finishing place.
export function cupPoints(race) {
  const order = standings(race);
  const table = race.cup.points;
  const out = {};
  order.forEach((kart, i) => { out[kart.id] = table[i] || 0; });
  return out;
}

// A scripted "good driver" for tests and the attract/demo state: the
// same centreline brain the AI uses, at full player skill.
export function autopilotInput(race) {
  const kart = playerKart(race);
  const ctl = aiInput(race, kart, 1 / 60);
  return { steer: ctl.steer, throttle: 1, drift: ctl.drift, useItem: !!kart.heldItem };
}
