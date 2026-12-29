// Everything drawn on canvas. One unit is one tile; sprites stand with their feet at y = .5.
{
// wall (also the page ground), room, room shade, accent
const CHAPTERS = [
  { name: 'Corner gallery', c: ['#5b1230', '#f7cfa6', '#ecb98b', '#ffd23f'], tip: 'Walk into a wall to climb it. Press away from your feet to reverse gravity.' },
  { name: 'Harbor depot', c: ['#0c3f4c', '#f5deb3', '#e4c48f', '#ff6a3d'], tip: 'Guards are not strapped down. A fall of two tiles or more knocks them out.' },
  { name: 'Meridian bank', c: ['#43230f', '#f2cb62', '#e0b244', '#e8402a'], tip: 'Shock plates end the heist, even if you only fall past one.' },
  { name: 'Museum by night', c: ['#241a4d', '#f3b9c6', '#e39db0', '#fff07a'], tip: 'The vault door stays shut until you pick up the keycard.' },
  { name: 'Skyline tower', c: ['#8a1f12', '#ffdccb', '#f5bfa6', '#1f6fe0'], tip: 'Beams with solid caps run only while gravity is up or down. Climb a wall to switch them off.' },
  { name: 'Freight terminal', c: ['#1e2b30', '#f5b63a', '#de9c22', '#ffffff'], tip: 'Crates fall when gravity turns, and flatten any guard below them.' },
  { name: 'Observatory', c: ['#10345c', '#c3e6ea', '#9fd0d8', '#ff5a4d'], tip: 'Beams with ringed caps are the reverse: they run only while gravity is left or right.' },
  { name: 'Magnet works', c: ['#521040', '#f7b1a4', '#ea9488', '#ffe04a'], tip: 'Guards in red wear magnet boots and never fall. Dodge them, or drop a crate on them.' },
  { name: 'Crown treasury', c: ['#4c2c00', '#fae093', '#ecc968', '#d3224a'], tip: 'Several artifacts here. The exit opens when you hold them all.' },
  { name: 'The zero vault', c: ['#171516', '#f2ece3', '#dcd2c4', '#e5262b'], tip: 'Everything you have learned, in one building.' }];
const CASINO = { name: 'Zero-G casino', c: ['#8b0d2b', '#f8e4c4', '#e9cb9e', '#2456c8'], tip: 'A high-stakes job. Two artifacts, and the house is watching.' };

// Crew: passives only ever help, so every level stays solvable with anyone.
const CREW = [
  { id: 'vesper', name: 'Vesper', hat: 'hood', h: 1, w: 1, cost: 0, perk: 'The original. Quick, quiet, no special tricks.', opt: {} },
  { id: 'brick', name: 'Brick', hat: 'beanie', h: .94, w: 1.32, cost: 600, perk: 'Lands on guards and knocks them out.', opt: { stomp: true } },
  { id: 'wisp', name: 'Wisp', hat: 'top', h: 1.06, w: .8, cost: 1200, perk: 'Guards see one tile less.', opt: { sight: 2 } },
  { id: 'duchess', name: 'Duchess', hat: 'fedora', h: 1.05, w: 1, cost: 1800, perk: 'Fences every haul for 25% more.', opt: {}, cash: 1.25 },
  { id: 'static', name: 'Static', hat: 'antenna', h: .96, w: 1.05, cost: 2600, perk: 'Carries one extra EMP.', opt: {}, gear: { emp: 1 } },
  { id: 'orrin', name: 'Orrin', hat: 'cap', h: 1, w: 1.1, cost: 3600, perk: 'Carries one extra gravity glove charge.', opt: {}, gear: { glove: 1 } }];
// Suit, scarf
const SKINS = [
  { id: 'night', name: 'Night work', c: ['#1b151d', '#e5262b'], cost: 0 },
  { id: 'brass', name: 'Brass', c: ['#3b2508', '#ffb000'], cost: 250 },
  { id: 'harbor', name: 'Harbor', c: ['#0b3550', '#ff7a3c'], cost: 250 },
  { id: 'plum', name: 'Plum job', c: ['#4b0f45', '#ff9ec4'], cost: 400 },
  { id: 'opera', name: 'Opera', c: ['#7a0f1f', '#ffffff'], cost: 400, pack: 'skins' },
  { id: 'ghost', name: 'Ghost', c: ['#5d6470', '#bff2ff'], cost: 600, pack: 'skins' }];

const E = (g, x, y, a, b, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
const B = (g, x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const Pn = (g, f, ...p) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const Ln = (g, f, w, ...p) => { g.strokeStyle = f; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };

function thief(g, crew, skin, { t = 0, walk = 0, fall = 0, lag = 0 } = {}) {
  const [suit, scarf] = skin.c, W = .17 * crew.w, H = crew.h, sw = Math.sin(walk * Math.PI * 2) * .13, bob = Math.abs(sw) * .25, br = Math.sin(t * 3) * .008;
  g.save(); g.translate(0, .5); g.scale(1, H);
  E(g, 0, -.01, .22 * crew.w, .035, 'rgba(0,0,0,.22)');
  // scarf streams behind
  const f = Math.sin(t * 9) * .03, up = fall * .28;
  g.strokeStyle = scarf; g.lineWidth = .085; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.06, -.5 - bob);
  g.quadraticCurveTo(-.22, -.5 + f - up, -.36 - lag * .1, -.42 - f - up * 1.6); g.stroke();
  // legs
  const k = fall ? .09 : 0;
  Ln(g, suit, .1, -.06 * crew.w, -.22, -.07 - sw - k, -.05 - Math.max(0, sw) * .3 - k);
  Ln(g, suit, .1, .06 * crew.w, -.22, .07 + sw + k, -.05 - Math.max(0, -sw) * .3 - k * .4);
  // body
  B(g, -W, -.5 - bob - br, W * 2, .32, .12, suit);
  g.save(); g.beginPath(); g.roundRect(-W, -.5 - bob - br, W * 2, .32, .12); g.clip(); B(g, W * .35, -.52, W, .4, 0, 'rgba(255,255,255,.12)'); g.restore();
  // loot bag and arm
  E(g, -W - .03, -.29 - bob, .1, .12, '#c98c4a'); Ln(g, '#7a4d1e', .025, -W - .06, -.4 - bob, -W, -.4 - bob);
  Ln(g, suit, .085, W * .7, -.42 - bob, W + .07 + (fall ? .04 : 0), (fall ? -.52 : -.28) - bob + sw * .4);
  E(g, W + .08 + (fall ? .04 : 0), (fall ? -.54 : -.26) - bob + sw * .4, .04, .04, '#f4d9bd');
  // head
  const y = -.63 - bob - br; E(g, .01, y, .155, .15, suit);
  g.save(); g.beginPath(); g.ellipse(.01, y, .155, .15, 0, 0, 7); g.clip(); B(g, -.04, y - .065, .3, .12, .05, '#f7e3cd'); B(g, -.04, y - .065, .3, .05, 0, suit === '#5d6470' ? '#3b414b' : suit); g.restore();
  const bl = t % 3.7 < .12 ? .008 : .03; E(g, .045, y + .012, .017, bl, '#15101a'); E(g, .115, y + .012, .017, bl, '#15101a');
  B(g, -.11, -.525 - bob, .22, .075, .035, scarf);
  if (crew.hat === 'hood') Pn(g, suit, -.13, y - .04, -.2, y - .14, -.02, y - .145);
  if (crew.hat === 'beanie') { B(g, -.15, y - .17, .32, .1, .05, scarf); E(g, .01, y - .19, .04, .04, scarf); }
  if (crew.hat === 'top') { E(g, -.03, y - .19, .07, .065, suit); B(g, -.07, y - .15, .09, .03, .01, scarf); }
  if (crew.hat === 'fedora') { B(g, -.2, y - .12, .43, .045, .02, scarf); B(g, -.11, y - .24, .24, .14, .05, scarf); B(g, -.11, y - .15, .24, .035, 0, suit); }
  if (crew.hat === 'antenna') { Ln(g, scarf, .025, -.05, y - .13, -.09, y - .25); E(g, -.09, y - .26, .03, .03, scarf); B(g, -.13, y - .06, .06, .1, .02, scarf); }
  if (crew.hat === 'cap') { B(g, -.14, y - .16, .29, .1, .06, scarf); B(g, .08, y - .1, .17, .035, .015, scarf); }
  g.restore();
}

function guard(g, mag, ko, { t = 0, walk = 0 } = {}) {
  const u = mag ? '#c3202f' : '#2a5bc4', d = mag ? '#861020' : '#183a86', sk = '#e8b48a';
  g.save(); g.translate(0, .5);
  if (ko) {
    E(g, 0, -.01, .36, .04, 'rgba(0,0,0,.2)');
    B(g, -.32, -.2, .42, .19, .09, u); B(g, -.38, -.13, .14, .1, .04, '#1c1a22'); E(g, .2, -.13, .13, .125, sk);
    Ln(g, '#1c1a22', .022, .17, -.17, .23, -.11); Ln(g, '#1c1a22', .022, .23, -.17, .17, -.11); B(g, .29, -.2, .06, .18, .03, d);
    for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; E(g, .2 + Math.cos(a) * .17, -.36 + Math.sin(a) * .05, .028, .028, '#fff6c9'); }
    g.restore(); return;
  }
  const sw = Math.sin(walk * Math.PI * 2) * .11;
  E(g, 0, -.01, .24, .035, 'rgba(0,0,0,.22)');
  Ln(g, d, .12, -.07, -.22, -.08 - sw, -.06); Ln(g, d, .12, .07, -.22, .08 + sw, -.06);
  const bt = mag ? '#e9e4dc' : '#1c1a22'; B(g, -.16 - sw, -.08, .17, .08, .02, bt); B(g, .01 + sw, -.08, .17, .08, .02, bt);
  B(g, -.2, -.52, .4, .34, .11, u); B(g, .06, -.5, .14, .3, .08, 'rgba(255,255,255,.14)'); B(g, -.2, -.26, .4, .055, 0, '#1c1a22'); E(g, .09, -.42, .03, .035, '#ffd65a');
  Ln(g, d, .09, .04, -.42, .24, -.34); B(g, .22, -.385, .13, .08, .02, '#1c1a22');
  E(g, .02, -.64, .14, .135, sk); E(g, .09, -.64, .017, .024, '#1c1a22'); Ln(g, '#5a3420', .035, .06, -.575, .14, -.575);
  B(g, -.14, -.8, .3, .12, .05, u); B(g, .04, -.71, .2, .04, .015, '#1c1a22'); E(g, .05, -.745, .025, .025, '#ffd65a');
  g.restore();
}

const SHAPES = {
  vase(g, c, d) { g.fillStyle = c; g.beginPath(); g.moveTo(-.08, -.28); g.bezierCurveTo(-.05, -.1, -.24, -.1, -.2, .08); g.quadraticCurveTo(-.17, .24, -.08, .26); g.lineTo(.08, .26); g.quadraticCurveTo(.17, .24, .2, .08); g.bezierCurveTo(.24, -.1, .05, -.1, .08, -.28); g.fill(); B(g, -.2, .02, .4, .06, 0, d); B(g, -.11, -.3, .22, .05, .02, d); },
  crown(g, c, d) { Pn(g, c, -.24, .2, -.28, -.16, -.12, 0, 0, -.24, .12, 0, .28, -.16, .24, .2); B(g, -.24, .1, .48, .11, .02, d); E(g, 0, .155, .035, .035, '#fff'); E(g, 0, -.24, .04, .04, d); },
  mask(g, c, d) { g.fillStyle = c; g.beginPath(); g.moveTo(-.2, -.24); g.quadraticCurveTo(0, -.32, .2, -.24); g.quadraticCurveTo(.24, .14, 0, .28); g.quadraticCurveTo(-.24, .14, -.2, -.24); g.fill(); E(g, -.08, -.07, .05, .03, d); E(g, .08, -.07, .05, .03, d); Ln(g, d, .03, -.07, .12, 0, .16, .07, .12); },
  gem(g, c, d) { Pn(g, c, -.17, -.2, .17, -.2, .28, -.04, 0, .26, -.28, -.04); Pn(g, 'rgba(255,255,255,.55)', -.17, -.2, 0, -.2, -.1, -.04, -.28, -.04); Pn(g, d, .1, -.04, .28, -.04, 0, .26); },
  idol(g, c, d) { E(g, 0, -.16, .12, .12, c); B(g, -.16, -.06, .32, .2, .07, c); B(g, -.2, .14, .4, .11, .03, d); E(g, -.045, -.16, .02, .02, d); E(g, .045, -.16, .02, .02, d); },
  egg(g, c, d) { E(g, 0, .0, .18, .25, c); Ln(g, d, .035, -.16, -.03, -.08, .05, 0, -.03, .08, .05, .16, -.03); E(g, -.06, -.12, .03, .05, 'rgba(255,255,255,.6)'); },
  cup(g, c, d) { g.fillStyle = c; g.beginPath(); g.moveTo(-.2, -.24); g.lineTo(.2, -.24); g.quadraticCurveTo(.18, .06, 0, .06); g.quadraticCurveTo(-.18, .06, -.2, -.24); g.fill(); B(g, -.03, .04, .06, .16, 0, d); B(g, -.13, .19, .26, .06, .02, c); E(g, 0, -.24, .2, .035, d); },
  clock(g, c, d) { E(g, 0, 0, .24, .24, c); E(g, 0, 0, .17, .17, '#fffaf0'); Ln(g, d, .035, 0, -.1, 0, 0, .08, .05); B(g, -.04, -.31, .08, .08, .02, d); }
};
const NOUN = [['vase', 'vase'], ['tiara', 'crown'], ['mask', 'mask'], ['diamond', 'gem'], ['idol', 'idol'], ['jeweled egg', 'egg'], ['chalice', 'cup'], ['chronometer', 'clock'], ['urn', 'vase'], ['crown', 'crown'],
  ['visor', 'mask'], ['opal', 'gem'], ['statuette', 'idol'], ['geode', 'egg'], ['goblet', 'cup'], ['astrolabe', 'clock'], ['amphora', 'vase'], ['diadem', 'crown'], ['sapphire', 'gem'], ['compass', 'clock']];
const ADJ = ['sleepless', 'hollow', 'upside-down', 'admiral\u2019s', 'seventh', 'weeping', 'forged', 'smuggled', 'midnight', 'cracked', 'silent', 'gilded', 'borrowed', 'drowned', 'counterfeit', 'orphaned', 'floating', 'duke\u2019s', 'unfinished', 'lucky', 'velvet', 'cursed', 'nameless', 'painted', 'last'];
const artifact = i => { const n = i % 20, a = ((i / 20 | 0) + i) % 25; return { name: 'The ' + ADJ[a] + ' ' + NOUN[n][0], shape: NOUN[n][1] }; };

// Which way is the wall an object is fixed to?
const mount = (L, i) => { for (const d of [0, 1, 3, 2]) if (L.wall[i + L.off[d]]) return d; return 0; };

function room(g, L, c) {
  const [wall, rm, sh] = c;
  g.fillStyle = wall; g.fillRect(-9, -9, L.w + 18, L.h + 18);
  for (let i = 0; i < L.map.length; i++) if (!L.wall[i]) { g.fillStyle = rm; g.fillRect(i % L.w - .005, (i / L.w | 0) - .005, 1.01, 1.01); }
  for (let i = 0; i < L.map.length; i++) {
    const x = i % L.w, y = i / L.w | 0;
    if (L.wall[i]) {
      // inner blocks get faint coursing so they read as masonry
      if (x && y && x < L.w - 1 && y < L.h - 1) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + .06, y + .06, .88, .4); g.fillRect(x + .06, y + .54, .41, .4); g.fillRect(x + .53, y + .54, .41, .4); }
      continue;
    }
    // framed pictures and vents, tone on tone
    const r = (i * 7919 + L.w * 31 + L.start * 17) % 23;
    if (L.map[i] === '.' && r < 3) { B(g, x + .2, y + .22, .6, .5, .03, sh); B(g, x + .27, y + .29, .46, .36, .01, rm); if (r === 1) E(g, x + .5, y + .47, .1, .12, sh); else if (r) Pn(g, sh, x + .29, y + .64, x + .45, y + .4, x + .55, y + .53, x + .62, y + .46, x + .72, y + .64); else B(g, x + .33, y + .44, .34, .05, 0, sh); }
    // shadow under ceilings and beside walls (light from upper left), skirting on every face
    g.fillStyle = sh;
    if (L.wall[i - L.w]) g.fillRect(x, y, 1, .17);
    if (L.wall[i - 1]) g.fillRect(x, y, .1, 1);
    g.fillStyle = wall; g.globalAlpha = .55;
    if (L.wall[i + L.w]) g.fillRect(x, y + .95, 1, .055);
    if (L.wall[i + 1]) g.fillRect(x + .95, y, .055, 1);
    g.globalAlpha = 1;
  }
}

const ang = d => d * Math.PI / 2;
const at = (g, x, y, a, f) => { g.save(); g.translate(x + .5, y + .5); g.rotate(a); f(); g.restore(); };

function fixtures(g, L, s, c, t, shape) {
  const [wall, rm, sh, ac] = c, XY = i => [i % L.w, i / L.w | 0];
  for (let i = 0; i < L.map.length; i++) {
    const [x, y] = XY(i), ch = L.map[i];
    if (L.haz[i]) at(g, x, y, ang(mount(L, i)), () => {
      B(g, -.42, .36, .84, .14, .03, '#2a2228'); for (let k = -2; k < 3; k++) Pn(g, '#6c7787', k * .16 - .06, .37, k * .16, .12, k * .16 + .06, .37);
      const z = Math.sin(t * 13 + i) * .06; Ln(g, '#1587ff', .035, -.34, .1 + z, -.16, .02 - z, 0, .1 + z, .16, .0 - z, .34, .09 + z);
    });
    if (L.door[i]) {
      const v = L.wall[i - 1] && L.wall[i + 1];
      at(g, x, y, v ? ang(1) : 0, () => {
        if (s.key) { B(g, -.18, -.5, .36, .12, .02, '#8d8791'); B(g, -.18, .38, .36, .12, .02, '#8d8791'); return; }
        B(g, -.24, -.5, .48, 1, .04, '#6f6a76'); B(g, .02, -.5, .22, 1, .04, '#8f8a96'); E(g, 0, 0, .2, .2, '#3a3540'); Ln(g, ac, .05, 0, -.15, 0, .15); Ln(g, ac, .05, -.15, 0, .15, 0); E(g, 0, 0, .06, .06, ac);
      });
    }
    if (ch === 'E') { const op = s.got === L.all; at(g, x, y, ang(mount(L, i)), () => {
      B(g, -.36, -.42, .72, .92, .08, wall); B(g, -.27, -.33, .54, .83, .04, op ? '#fffbe8' : '#4a434d');
      if (op) { const p = .5 + Math.sin(t * 4) * .5; Pn(g, ac, 0, -.16 - p * .05, .16, .02 - p * .05, -.16, .02 - p * .05); B(g, -.05, .0 - p * .05, .1, .24, 0, ac); g.globalAlpha = .25 + p * .2; g.strokeStyle = '#fffbe8'; g.lineWidth = .06; g.strokeRect(-.4, -.46, .8, .94); g.globalAlpha = 1; }
      else { B(g, -.1, .02, .2, .17, .03, '#f1e7d8'); g.strokeStyle = '#f1e7d8'; g.lineWidth = .045; g.beginPath(); g.arc(0, .02, .07, Math.PI, 0); g.stroke(); }
    }); }
    const k = L.arts.indexOf(i);
    if (k >= 0 && !(s.got >> k & 1)) at(g, x, y, ang(mount(L, i)), () => {
      B(g, -.25, .34, .5, .16, .02, wall); g.globalAlpha = .55; E(g, 0, -.02, .42, .42, '#fffdf2'); g.globalAlpha = 1;
      g.translate(0, -.02 + Math.sin(t * 2.4 + i) * .025); g.scale(1.08, 1.08); (SHAPES[shape] || SHAPES.gem)(g, wall, wall); g.scale(.86, .86); SHAPES[shape](g, ac, shade(ac));
    });
    if (i === L.key && !s.key) at(g, x, y, Math.sin(t * 2) * .12, () => { B(g, -.27, -.18, .54, .36, .05, '#241d28'); B(g, -.23, -.14, .46, .28, .03, '#fffdf5'); B(g, -.23, -.08, .46, .07, 0, '#241d28'); B(g, -.17, .04, .1, .06, .01, ac === '#ffffff' ? '#e5262b' : ac); });
    if (i === L.bonus && !s.bonus) at(g, x, y, ang(mount(L, i)), () => { E(g, 0, .26, .23, .22, '#3d7a3f'); Pn(g, '#3d7a3f', -.1, .12, .1, .12, .15, -.06, -.15, -.06); B(g, -.12, .05, .24, .05, .02, '#f5e6b8'); E(g, 0, .28, .11, .11, '#f5e6b8'); Ln(g, '#3d7a3f', .04, 0, .21, 0, .35); });
  }
  // beams: solid caps run with vertical gravity, ringed caps with horizontal
  for (let i = 0; i < L.map.length; i++) if (L.beam[i]) {
    const [x, y] = XY(i), ch = L.map[i], v = ch === 'v' || ch === 'V', on = GH.beamLive(L, s, i), col = L.beam[i] === 1 ? '#e0142c' : '#0b62e6', o = v ? L.w : 1;
    at(g, x, y, v ? 0 : -Math.PI / 2, () => {
      if (on) { g.globalAlpha = .25; B(g, -.12, -.5, .24, 1, 0, col); g.globalAlpha = 1; B(g, -.045, -.5, .09, 1, 0, col); B(g, -.015, -.5, .03, 1, 0, '#fff'); }
      else { g.globalAlpha = .5; for (let k = 0; k < 4; k++) B(g, -.018, -.45 + k * .25, .036, .12, 0, col); g.globalAlpha = 1; }
      const cap = yy => { E(g, 0, yy, .17, .17, '#2a2228'); E(g, 0, yy, .11, .11, col); if (L.beam[i] === 2) E(g, 0, yy, .06, .06, '#fff'); };
      if (L.wall[i - o]) cap(-.45); if (L.wall[i + o]) cap(.45);
    });
  }
}

function crate(g) { B(g, -.46, -.46, .92, .96, .04, '#6b3c14'); B(g, -.4, -.4, .8, .84, .02, '#b87333'); B(g, -.4, -.4, .8, .12, .02, '#d79352'); Ln(g, '#6b3c14', .09, -.34, .37, .34, -.3); g.strokeStyle = '#6b3c14'; g.lineWidth = .05; g.strokeRect(-.4, -.4, .8, .84); }

function shade(h, k = .72) { return '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join(''); }

globalThis.ART = { CHAPTERS, CASINO, CREW, SKINS, SHAPES, thief, guard, crate, room, fixtures, artifact, at, ang, shade, E, B };
}
