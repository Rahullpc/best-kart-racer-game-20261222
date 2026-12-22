// TILTYARD render: the circuit as a wooden tilt-table on cream paper.
// The board itself visibly tips with the tilt vector — perspective
// shear, a sliding shadow, and a big downhill arrow — so the hook
// reads in a single frame with no caption.

import { BOARD, pointAt, standings } from './logic.js';

const INK = '#2b1d12';
const PAPER = '#f6ecd7';
const TERRA = '#b5441c';
const BRASS = '#c99a2c';

export function drawBoard(ctx, race, view = {}) {
  const { w, h } = BOARD;
  ctx.clearRect(0, 0, w, h);
  // Paper with faint ruled lines, like a newspaper sheet.
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(43,29,18,0.055)';
  ctx.lineWidth = 1;
  for (let y = 28; y < h; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  const tilt = race.tilt;
  const shearX = tilt.x * 0.045;
  const shearY = tilt.y * 0.03;
  const drop = 16 + Math.abs(tilt.x) * 22;

  // Table shadow slides away from the raised side.
  ctx.save();
  ctx.translate(w / 2 - tilt.x * 26, h / 2 + drop);
  ctx.transform(1, shearY, shearX, 0.965, 0, 0);
  ctx.fillStyle = 'rgba(43,29,18,0.30)';
  roundRect(ctx, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 26);
  ctx.fill();
  ctx.restore();

  // The wooden table, tipped.
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.transform(1, shearY, shearX, 0.965, 0, 0);
  ctx.translate(-w / 2, -h / 2);
  drawTable(ctx, race);
  drawTrack(ctx, race);
  drawBoxes(ctx, race);
  drawLoose(ctx, race);
  for (const kart of [...race.karts].sort((a, b) => a.y - b.y)) drawKart(ctx, kart, race);
  ctx.restore();

  drawDownhillArrow(ctx, race);
  if (view.countdown != null && view.countdown > 0) drawCountdown(ctx, view.countdown);
  if (view.banner) drawBanner(ctx, view.banner);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTable(ctx, race) {
  const { w, h } = BOARD;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#a9713d');
  grad.addColorStop(0.5, '#96602f');
  grad.addColorStop(1, '#7d4f26');
  ctx.fillStyle = grad;
  roundRect(ctx, 12, 12, w - 24, h - 24, 24);
  ctx.fill();
  // Planks.
  ctx.strokeStyle = 'rgba(43,29,18,0.18)';
  ctx.lineWidth = 2;
  for (let y = 92; y < h - 20; y += 80) { ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke(); }
  // Brass corners and the engraved yard name.
  ctx.fillStyle = BRASS;
  for (const [x, y] of [[30, 30], [w - 30, 30], [30, h - 30], [w - 30, h - 30]]) {
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = BRASS;
  }
  ctx.fillStyle = 'rgba(246,236,215,0.85)';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`— ${race.track.def.name.toUpperCase()} · ${race.cup.name.toUpperCase()} —`, w / 2, h - 26);
  drawInfield(ctx, race);
}

// The printed emblem in the middle of the table: concentric brass
// rings, a giant serif 8 for the eight karts, and the house motto.
function drawInfield(ctx, race) {
  const cx = BOARD.w / 2, cy = BOARD.h / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(246,236,215,0.5)';
  for (const r of [118, 96, 74]) {
    ctx.lineWidth = r === 96 ? 5 : 2;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(246,236,215,0.92)';
  ctx.font = '700 92px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('8', cx, cy + 26);
  ctx.font = 'italic 600 16px Georgia, serif';
  ctx.fillText('karts · one table', cx, cy + 56);
  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = 'rgba(246,236,215,0.75)';
  ctx.fillText('T I L T   R E S P O N S I B L Y', cx, cy - 128);
  // Brass studs scattered on the wood, deterministic per track.
  ctx.fillStyle = 'rgba(201,154,44,0.8)';
  let s = race.track.def.name.length * 977;
  for (let i = 0; i < 26; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const x = 60 + (s % 840);
    s = (s * 1664525 + 1013904223) >>> 0;
    const y = 60 + (s % 520);
    ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function tracePath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

function drawTrack(ctx, race) {
  const { pts, def } = race.track;
  // Terracotta kerb, then the cream racing surface, then a dashed line.
  ctx.lineJoin = 'round';
  tracePath(ctx, pts);
  ctx.strokeStyle = TERRA;
  ctx.lineWidth = def.width + 16;
  ctx.stroke();
  tracePath(ctx, pts);
  ctx.strokeStyle = '#efe3c8';
  ctx.lineWidth = def.width;
  ctx.stroke();
  tracePath(ctx, pts);
  ctx.strokeStyle = 'rgba(181,68,28,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 14]);
  ctx.stroke();
  ctx.setLineDash([]);
  drawFinish(ctx, race);
  drawGridSlots(ctx, race);
}

function drawFinish(ctx, race) {
  const p = pointAt(race.track.pts, race.track.cum, 0);
  const half = race.track.def.width / 2;
  const squares = 8, sq = race.track.def.width / squares;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.ty, p.tx));
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < squares; c++) {
      ctx.fillStyle = (r + c) % 2 ? INK : '#fffaf0';
      ctx.fillRect(-sq / 2 + r * sq - sq / 2, -half + c * sq, sq, sq);
    }
  }
  ctx.restore();
  // Two chequered flags on brass poles either side of the line.
  for (const side of [-1, 1]) {
    const fx = p.x + p.nx * side * (half + 16);
    const fy = p.y + p.ny * side * (half + 16);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fx, fy + 26); ctx.lineTo(fx, fy - 30); ctx.stroke();
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 ? INK : '#fffaf0';
        ctx.fillRect(fx + c * 7, fy - 30 + r * 7, 7, 7);
      }
    }
  }
  ctx.fillStyle = INK;
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  const labelX = Math.max(64, Math.min(BOARD.w - 64, p.x + p.nx * (half + 34)));
  const labelY = Math.max(30, Math.min(BOARD.h - 44, p.y + p.ny * (half + 34)));
  ctx.fillText('FINISH', labelX, labelY + 5);
}

function drawGridSlots(ctx, race) {
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 2), col = i % 2;
    const p = pointAt(race.track.pts, race.track.cum, race.track.length - (46 + row * 52));
    const side = (col === 0 ? -1 : 1) * race.track.def.width * 0.24;
    const x = p.x + p.nx * side, y = p.y + p.ny * side;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(p.ty, p.tx));
    ctx.strokeStyle = 'rgba(43,29,18,0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-19, -13, 38, 26);
    ctx.restore();
    ctx.fillStyle = 'rgba(43,29,18,0.65)';
    ctx.fillText(String(i + 1), x, y - 18);
  }
}

function drawBoxes(ctx, race) {
  for (const box of race.track.boxes) {
    if (box.taken > 0) continue;
    ctx.save();
    ctx.translate(box.x, box.y);
    ctx.fillStyle = BRASS;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    roundRect(ctx, -14, -14, 28, 28, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '700 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, 7);
    ctx.restore();
  }
  ctx.fillStyle = INK;
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'center';
  const label = race.track.boxes[0];
  if (label) ctx.fillText('item boxes', Math.max(72, Math.min(BOARD.w - 72, label.x)), label.y - 24);
}

function drawLoose(ctx, race) {
  for (const item of race.loose) {
    ctx.save();
    ctx.translate(item.x, item.y);
    // Motion streak opposite the roll, so sliding reads at a glance.
    ctx.strokeStyle = 'rgba(43,29,18,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-item.vx * 0.14, -item.vy * 0.14);
    ctx.lineTo(0, 0);
    ctx.stroke();
    if (item.id === 'oil-slick' || item.id === 'glue-pot') {
      ctx.fillStyle = item.id === 'oil-slick' ? 'rgba(30,24,40,0.82)' : 'rgba(122,59,105,0.85)';
      ctx.beginPath(); ctx.ellipse(0, 0, 24, 15, item.age, 0, Math.PI * 2); ctx.fill();
    } else if (item.id === 'crate') {
      ctx.rotate(item.age * 0.6);
      ctx.fillStyle = '#b98a4e'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.fillRect(-15, -15, 30, 30); ctx.strokeRect(-15, -15, 30, 30);
      ctx.beginPath(); ctx.moveTo(-15, -15); ctx.lineTo(15, 15);
      ctx.moveTo(15, -15); ctx.lineTo(-15, 15); ctx.stroke();
    } else if (item.id === 'spring-pad') {
      ctx.fillStyle = TERRA; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      roundRect(ctx, -17, -11, 34, 22, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fffaf0'; ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('≋', 0, 6);
    } else {
      const grad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 14);
      grad.addColorStop(0, '#f3d98b');
      grad.addColorStop(1, '#9a741f');
      ctx.fillStyle = item.id === 'soap-bar' ? '#e8b7c8' : grad;
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.font = '700 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.name, item.x, item.y - 22);
  }
}

function drawKart(ctx, kart, race) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // Contact shadow offset against the tilt.
  ctx.fillStyle = 'rgba(43,29,18,0.35)';
  ctx.beginPath();
  ctx.ellipse(-race.tilt.x * 8, 7 - race.tilt.y * 6, 20, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(kart.angle);
  ctx.scale(1.22, 1.22);
  // Wheels, sticking out past the bodywork.
  ctx.fillStyle = INK;
  for (const [x, y] of [[13, -14], [13, 14], [-14, -14], [-14, 14]]) {
    roundRect(ctx, x - 7, y - 4.5, 14, 9, 3);
    ctx.fill();
  }
  // Rear spoiler on two struts.
  ctx.fillStyle = kart.trim;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  roundRect(ctx, -24, -13, 7, 26, 3);
  ctx.fill(); ctx.stroke();
  // Body: a long editorial soapbox kart with a brass nose.
  ctx.fillStyle = kart.colour;
  ctx.lineWidth = 2;
  roundRect(ctx, -20, -11, 40, 22, 9);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = BRASS;
  ctx.beginPath(); ctx.moveTo(20, -6); ctx.lineTo(30, 0); ctx.lineTo(20, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Cockpit opening, then the driver helmet inside it.
  ctx.fillStyle = 'rgba(43,29,18,0.55)';
  ctx.beginPath(); ctx.ellipse(-4, 0, 10, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = kart.trim;
  ctx.beginPath(); ctx.arc(-4, 0, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = kart.colour;
  ctx.beginPath(); ctx.arc(-4, 0, 6.5, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  ctx.strokeStyle = TERRA;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, 3); ctx.quadraticCurveTo(-22, 8, -28, 2); ctx.stroke();
  // Number roundel.
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath(); ctx.arc(8, 0, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(kart.id + 1), 8, 4);
  ctx.restore();

  // Name tag: player always, rivals when the frame is a staged shot.
  ctx.font = kart.isPlayer ? '700 14px Georgia, serif' : '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  const label = kart.isPlayer ? 'YOU ▾' : kart.name;
  const wpx = ctx.measureText(label).width + 12;
  ctx.fillStyle = kart.isPlayer ? TERRA : 'rgba(246,236,215,0.88)';
  roundRect(ctx, kart.x - wpx / 2, kart.y - 42, wpx, 17, 8);
  ctx.fill();
  ctx.fillStyle = kart.isPlayer ? '#fffaf0' : INK;
  ctx.fillText(label, kart.x, kart.y - 29);
  if (kart.spin > 0) {
    ctx.fillStyle = TERRA;
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText('✦ ✦', kart.x, kart.y - 50);
  }
  if (kart.boost > 0) {
    ctx.strokeStyle = 'rgba(181,68,28,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(kart.x - Math.cos(kart.angle) * 24, kart.y - Math.sin(kart.angle) * 24);
    ctx.lineTo(kart.x - Math.cos(kart.angle) * 52, kart.y - Math.sin(kart.angle) * 52);
    ctx.stroke();
  }
}

function drawDownhillArrow(ctx, race) {
  const { x, y } = race.tilt;
  const mag = Math.hypot(x, y);
  if (mag < 0.12) return;
  const cx = BOARD.w / 2, cy = 66;
  const ang = Math.atan2(y, x);
  const len = 46 + mag * 66;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  ctx.fillStyle = TERRA;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-len / 2, -11);
  ctx.lineTo(len / 2 - 20, -11);
  ctx.lineTo(len / 2 - 20, -24);
  ctx.lineTo(len / 2 + 8, 0);
  ctx.lineTo(len / 2 - 20, 24);
  ctx.lineTo(len / 2 - 20, 11);
  ctx.lineTo(-len / 2, 11);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('DOWNHILL — everything slides this way', cx, cy - 36);
}

function drawCountdown(ctx, seconds) {
  const n = Math.ceil(seconds);
  // Start lights: three brass lamps, lit as the count falls.
  const cx = BOARD.w / 2;
  ctx.fillStyle = INK;
  roundRect(ctx, cx - 86, 52, 172, 54, 12);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < 4 - n ? TERRA : 'rgba(246,236,215,0.25)';
    ctx.beginPath(); ctx.arc(cx - 48 + i * 48, 79, 17, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.font = '700 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(n), cx, 190);
}

function drawBanner(ctx, text) {
  ctx.font = '700 34px Georgia, serif';
  const wpx = ctx.measureText(text).width + 56;
  ctx.fillStyle = 'rgba(246,236,215,0.94)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, BOARD.w / 2 - wpx / 2, BOARD.h - 92, wpx, 56, 10);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = TERRA;
  ctx.textAlign = 'center';
  ctx.fillText(text, BOARD.w / 2, BOARD.h - 55);
}

// Standings lines for the side rail, shared by HUD and podium.
export function standingsLines(race) {
  return standings(race).map((kart, i) => ({
    place: i + 1,
    name: kart.name,
    driver: kart.driver,
    colour: kart.colour,
    lap: Math.min(kart.lap, race.laps),
    finished: kart.finished,
    finishTime: kart.finishTime,
    isPlayer: kart.isPlayer,
  }));
}
