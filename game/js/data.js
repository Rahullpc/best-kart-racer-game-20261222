// TILTYARD data: 8 named racers, 6 tilt-tracks in 4 cups, 12 items.
// Every name, colour and layout here is original to this game.

export const RACERS = [
  { name: 'YOU',        driver: 'The Gazette Ace', colour: '#b5441c', trim: '#f3e2c2', skill: 1.00 },
  { name: 'MABEL',      driver: 'Mabel Quill',     colour: '#2e6f6a', trim: '#f3e2c2', skill: 0.97 },
  { name: 'OTTO',       driver: 'Otto Brass',      colour: '#c99a2c', trim: '#3a2a18', skill: 0.96 },
  { name: 'PRIYA',      driver: 'Priya Nair',      colour: '#7a3b69', trim: '#f3e2c2', skill: 0.98 },
  { name: 'CASIMIR',    driver: 'Casimir Vane',    colour: '#33526e', trim: '#f3e2c2', skill: 0.95 },
  { name: 'JUNIPER',    driver: 'Juniper Holt',    colour: '#5d7a2e', trim: '#f3e2c2', skill: 0.94 },
  { name: 'THEO',       driver: 'Theo Marchetti',  colour: '#8c2f39', trim: '#f3e2c2', skill: 0.93 },
  { name: 'WREN',       driver: 'Wren Halloway',   colour: '#e0d6bd', trim: '#b5441c', skill: 0.92 },
];

// Track shapes are closed centrelines in board coordinates (960 x 640).
// `kind` selects the generator in logic.js; `wobble` bends the loop so
// no two circuits share a racing line.
export const TRACKS = [
  { id: 'gazette-oval',  name: 'Gazette Oval',    cup: 'Morning Cup',   kind: 'oval',    wobble: 0.00, width: 118, laps: 3, note: 'A gentle table to learn the tilt on.' },
  { id: 'hairpin-hill',  name: 'Hairpin Hill',    cup: 'Morning Cup',   kind: 'hairpin', wobble: 0.16, width: 104, laps: 3, note: 'One long climb, one spiteful hairpin.' },
  { id: 'figure-eight',  name: 'Figure-Eight',    cup: 'Noon Cup',      kind: 'eight',   wobble: 0.10, width: 100, laps: 3, note: 'Cross your own downhill twice a lap.' },
  { id: 'chicane-row',   name: 'Chicane Row',     cup: 'Noon Cup',      kind: 'chicane', wobble: 0.22, width: 98,  laps: 3, note: 'Four kinks that punish a greedy tilt.' },
  { id: 'spiral-yard',   name: 'Spiral Yard',     cup: 'Evening Cup',   kind: 'spiral',  wobble: 0.12, width: 96,  laps: 3, note: 'Wind in, wind out, items roll to the middle.' },
  { id: 'grand-tiltyard',name: 'Grand Tiltyard',  cup: 'Champions Cup', kind: 'grand',   wobble: 0.26, width: 110, laps: 3, note: 'Every bend the Gazette could afford.' },
];

export const CUPS = [
  { name: 'Morning Cup',   tracks: ['gazette-oval', 'hairpin-hill'],      aiSkill: 0.90, points: [10, 8, 6, 5, 4, 3, 2, 1] },
  { name: 'Noon Cup',      tracks: ['figure-eight', 'chicane-row'],       aiSkill: 0.95, points: [10, 8, 6, 5, 4, 3, 2, 1] },
  { name: 'Evening Cup',   tracks: ['spiral-yard', 'hairpin-hill'],       aiSkill: 1.00, points: [10, 8, 6, 5, 4, 3, 2, 1] },
  { name: 'Champions Cup', tracks: ['grand-tiltyard', 'figure-eight'],    aiSkill: 1.05, points: [10, 8, 6, 5, 4, 3, 2, 1] },
];

// 12 items. Loose items (ball, crate, oil, soap, glue, spring) are
// physical objects on the board: the tilt you make rolls them downhill,
// including back into whoever dropped them.
export const ITEMS = [
  { id: 'brass-ball',   name: 'Brass Ball',   glyph: '●', kind: 'loose',  blurb: 'Rolls downhill. Spins whoever it meets.' },
  { id: 'crate',        name: 'Crate',        glyph: '▦', kind: 'loose',  blurb: 'Slides slowly, blocks the line.' },
  { id: 'oil-slick',    name: 'Oil Slick',    glyph: '◍', kind: 'loose',  blurb: 'Creeps downhill. Zero grip on contact.' },
  { id: 'soap-bar',     name: 'Soap Bar',     glyph: '▭', kind: 'loose',  blurb: 'Skates far and fast on a tilt.' },
  { id: 'glue-pot',     name: 'Glue Pot',     glyph: '◉', kind: 'loose',  blurb: 'Sticks karts to a crawl.' },
  { id: 'spring-pad',   name: 'Spring Pad',   glyph: '≋', kind: 'loose',  blurb: 'Bounces the next kart forward.' },
  { id: 'kite-boost',   name: 'Kite Boost',   glyph: '◆', kind: 'self',   blurb: 'A kite catches the board-wind: boost.' },
  { id: 'magnet-marble',name: 'Magnet Marble',glyph: '◎', kind: 'self',   blurb: 'Pulls item boxes and loose brass to you.' },
  { id: 'anchor',       name: 'Anchor',       glyph: '⚓', kind: 'self',   blurb: 'Heavy and unspinnable for six seconds.' },
  { id: 'gust-fan',     name: 'Gust Fan',     glyph: '✦', kind: 'blast',  blurb: 'Blows every rival kart sideways.' },
  { id: 'bell',         name: 'Dinner Bell',  glyph: '♪', kind: 'blast',  blurb: 'Rings nearby rivals into a wobble.' },
  { id: 'mirror-marble',name: 'Mirror Marble',glyph: '◐', kind: 'blast',  blurb: 'Reverses the tilt for everyone else.' },
];

export const CONTROLS = [
  ['W / ↑', 'accelerate'], ['S / ↓', 'brake & reverse'],
  ['A D / ← →', 'steer — and tip the whole circuit'],
  ['Shift', 'drift'], ['Space / E / click', 'use item'],
  ['P · R · M', 'pause · restart · mute'],
];
