// Gravity Heist rules engine, solver and level generator.
// Pure logic with no DOM, shared by the game page and tools/build-levels.mjs.
//
// Directions: 0 down, 1 left, 2 up, 3 right. Gravity is one of them.
// The world only moves when the thief does, so every level can be solved exactly.
//
// Level = { w, map, par, bpar } where map is rows joined into one string:
//   # wall   . empty   P thief   E exit    A artifact   $ cash bag   K keycard
//   D vault door       x shock plate       C crate
//   g q  guard, walking one way or the other
//   1 2 3 4  magnet guard clamped to the floor / left / ceiling / right
//   v h  beam (vertical / horizontal) live while gravity is up or down
//   V H  beam (vertical / horizontal) live while gravity is left or right
{
const FALL_KO = 2, SIGHT = 3;

function parse(lv) {
  const { w, map } = lv, h = map.length / w, n = w * h;
  const L = { w, h, off: [w, -1, -w, 1], wall: new Uint8Array(n), door: new Uint8Array(n), haz: new Uint8Array(n),
    beam: new Uint8Array(n), arts: [], key: -1, bonus: -1, exit: -1, start: -1, guards: [], crates: [], map };
  for (let i = 0; i < n; i++) {
    const c = map[i];
    if (c === '#') L.wall[i] = 1;
    else if (c === 'D') L.door[i] = 1;
    else if (c === 'x') L.haz[i] = 1;
    else if (c === 'v' || c === 'h') L.beam[i] = 1;
    else if (c === 'V' || c === 'H') L.beam[i] = 2;
    else if (c === 'A') L.arts.push(i);
    else if (c === 'K') L.key = i;
    else if (c === '$') L.bonus = i;
    else if (c === 'E') L.exit = i;
    else if (c === 'P') L.start = i;
    else if (c === 'C') L.crates.push(i);
    else if (c === 'g' || c === 'q') L.guards.push({ p: i, d: c === 'g' ? 1 : -1, m: -1, ko: false });
    else if (c >= '1' && c <= '4') L.guards.push({ p: i, d: 1, m: +c - 1, ko: false });
  }
  L.all = (1 << L.arts.length) - 1;
  return L;
}

function begin(L) {
  return { p: L.start, g: 0, crates: L.crates.slice(), guards: L.guards.map(o => ({ ...o })), got: 0, key: false, bonus: false, emp: 0, out: false, dead: '' };
}

const beamLive = (L, s, i) => L.beam[i] && !s.emp && L.beam[i] === (s.g % 2 ? 2 : 1);
const solid = (L, s, i) => L.wall[i] || (L.door[i] && !s.key);
const facing = (s, o) => ((o.m >= 0 ? o.m : s.g) + (o.d > 0 ? 1 : 3)) % 4;

// Cells a guard can see from where they stand.
function sight(L, s, o, range = SIGHT) {
  const out = [], k = L.off[facing(s, o)];
  for (let i = 1, q = o.p + k; i <= range && !solid(L, s, q) && !s.crates.includes(q); i++, q += k) out.push(q);
  return out;
}

// a: 0-3 arrow, 4-7 glove shift toward a-4, 8 EMP (takes no turn).
function step(L, s0, a, opt = {}) {
  const s = { p: s0.p, g: s0.g, crates: s0.crates.slice(), guards: s0.guards.map(o => ({ p: o.p, d: o.d, m: o.m, ko: o.ko })),
    got: s0.got, key: s0.key, bonus: s0.bonus, emp: s0.emp, out: false, dead: '' };
  if (a === 8) { s.emp = 6; s.ev = { emp: true, fall: [], gmid: s.guards.map(o => o.p), picks: [] }; return s; }
  const ev = s.ev = { walk: -1, fall: [], shift: false, gmid: null, picks: [], kos: 0 };
  const visit = q => {
    if (L.haz[q]) { s.dead = 'shock'; return; }
    if (beamLive(L, s, q)) { s.dead = 'beam'; return; }
    const k = L.arts.indexOf(q);
    if (k >= 0 && !(s.got >> k & 1)) { s.got |= 1 << k; ev.picks.push([q, 'A']); }
    if (q === L.key && !s.key) { s.key = true; ev.picks.push([q, 'K']); }
    if (q === L.bonus && !s.bonus) { s.bonus = true; ev.picks.push([q, '$']); }
    if (q === L.exit && s.got === L.all) s.out = true;
  };
  if (a >= 4) { s.g = a - 4; ev.shift = true; }
  else if (a === (s.g + 2) % 4) { s.g = a; ev.shift = true; }
  else if (a !== s.g) {
    const q = s.p + L.off[a];
    if (solid(L, s, q) || s.crates.includes(q)) { s.g = a; ev.shift = true; }
    else { s.p = q; ev.walk = q; }
  }
  visit(s.p);

  // Everything loose falls, furthest along gravity first.
  const k = L.off[s.g], along = i => (s.g % 2 ? i % L.w : (i / L.w) | 0) * (s.g === 0 || s.g === 3 ? 1 : -1);
  const bodies = [{ t: 0, i: 0, v: along(s.p) }];
  s.crates.forEach((c, i) => bodies.push({ t: 1, i, v: along(c) }));
  s.guards.forEach((o, i) => { if (o.m < 0) bodies.push({ t: 2, i, v: along(o.p) }); });
  bodies.sort((x, y) => y.v - x.v || x.t - y.t);
  const rest = new Set(), swept = [];
  for (const b of bodies) {
    if (b.t === 0) {
      while (!s.dead && !s.out && !solid(L, s, s.p + k) && !rest.has(s.p + k)) { s.p += k; ev.fall.push(s.p); visit(s.p); }
      rest.add(s.p);
    } else if (b.t === 1) {
      let c = s.crates[b.i];
      while (!solid(L, s, c + k) && !rest.has(c + k)) { c += k; swept.push(c); }
      s.crates[b.i] = c; rest.add(c);
    } else {
      const o = s.guards[b.i]; let n = 0;
      while (!solid(L, s, o.p + k) && !(rest.has(o.p + k) && o.p + k !== s.p)) { o.p += k; n++; }
      if (n >= FALL_KO && !o.ko) { o.ko = true; ev.kos++; }
    }
  }
  ev.gmid = s.guards.map(o => o.p);
  for (const o of s.guards) if (!o.ko && swept.includes(o.p)) { o.ko = true; ev.kos++; }
  if (s.out || s.dead) return s;
  const fell = ev.fall.length > 0;
  for (const o of s.guards) if (!o.ko && (o.p === s.p || (o.m >= 0 && ev.fall.includes(o.p)))) {
    if (opt.stomp && fell) { o.ko = true; ev.kos++; } else { s.dead = 'grab'; return s; }
  }
  for (const o of s.guards) if (!o.ko) {
    const og = o.m >= 0 ? o.m : s.g, q = o.p + L.off[facing(s, o)], f = q + L.off[og];
    if (!solid(L, s, q) && !s.crates.includes(q) && (solid(L, s, f) || s.crates.includes(f))) o.p = q; else o.d = -o.d;
    if (o.p === s.p) { s.dead = 'grab'; return s; }
  }
  for (const o of s.guards) if (!o.ko && sight(L, s, o, opt.sight).includes(s.p)) { s.dead = 'seen'; return s; }
  if (s.emp) s.emp--;
  return s;
}

function keyOf(s) {
  let k = s.p + ',' + s.g + ',' + s.got + ',' + (s.key ? 1 : 0) + (s.bonus ? 1 : 0) + s.emp;
  if (s.crates.length) k += 'c' + s.crates.slice().sort((a, b) => a - b).join();
  for (const o of s.guards) k += o.ko ? 'k' : 'g' + o.p + (o.d > 0 ? '+' : '-');
  return k;
}

// Breadth-first search: the shortest escape, and the shortest one with the cash bag.
function solve(L, s0 = begin(L), { cap = 40000, bag = true, opt } = {}) {
  const st = [s0], from = [-1], act = [-1], seen = new Set([keyOf(s0)]);
  let plain = -1, full = -1;
  const path = i => { const r = []; for (; from[i] >= 0; i = from[i]) r.unshift(act[i]); return r; };
  for (let i = 0; i < st.length && st.length < cap; i++) {
    const s = st[i]; if (s.out) continue;
    for (let a = 0; a < 4; a++) {
      const n = step(L, s, a, opt); if (n.dead) continue;
      const k = keyOf(n); if (seen.has(k)) continue;
      seen.add(k); st.push(n); from.push(i); act.push(a);
      if (n.out) {
        if (plain < 0) plain = st.length - 1;
        if (n.bonus && full < 0) full = st.length - 1;
        if (!bag || full >= 0) return { path: path(plain), full: full < 0 ? null : path(full), states: st.length };
      }
    }
    st[i] = null;
  }
  return plain < 0 ? null : { path: path(plain), full: null, states: st.length };
}

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// What a level at chapter ch (0-9), step t (0-1) should contain.
function specFor(ch, t) {
  const S = (from, a, b) => ch < from ? 0 : Math.round(a + (b - a) * t), last = ch === 9;
  return {
    w: Math.min(13, 8 + (ch >> 1) + Math.round(t * 1.4)), h: Math.min(12, 8 + (ch >> 1) + Math.round(t * .8)),
    guards: ch === 0 ? 0 : ch === 1 ? S(1, 1, 3) : 1 + (t > .5 ? 1 : 0), haz: S(2, 2, 5), door: ch === 3 || last || (ch > 3 && t > .55) ? 1 : 0,
    beams: ch === 4 ? S(4, 1, 3) : ch > 4 ? 1 : 0, crates: ch === 5 ? S(5, 1, 3) : ch > 5 ? 1 : 0, cross: ch === 6 ? S(6, 1, 3) : ch > 6 ? 1 : 0,
    mags: ch === 7 ? S(7, 1, 2) : ch > 7 ? 1 : 0, arts: ch === 8 ? S(8, 2, 3) : last ? 2 : ch > 2 && t > .8 ? 2 : 1,
    target: Math.round(5 + ch * 1.9 + t * 7)
  };
}

function draft(sp, R) {
  const { w, h } = sp, m = Array(w * h).fill('.'), I = (x, y) => y * w + x, ri = n => R() * n | 0;
  for (let x = 0; x < w; x++) m[I(x, 0)] = m[I(x, h - 1)] = '#';
  for (let y = 0; y < h; y++) m[I(0, y)] = m[I(w - 1, y)] = '#';
  const mirror = R() < .45, put = (x, y) => { m[I(x, y)] = '#'; if (mirror) m[I(w - 1 - x, y)] = '#'; };
  for (let b = Math.round(w * h / (mirror ? 26 : 15)); b--;) {
    const hz = R() < .5, len = 1 + ri(4); let x = 1 + ri(w - 2), y = 1 + ri(h - 2);
    for (let j = 0; j < len && x < w - 1 && y < h - 1; j++) { put(x, y); hz ? x++ : y++; }
  }
  const off = [w, -1, -w, 1];
  if (sp.door) {
    // A sealed one-cell vault holding the first artifact, opened by the keycard.
    const x = 2 + ri(w - 4), y = 2 + ri(h - 4), c = I(x, y), d = ri(4);
    for (let yy = -1; yy < 2; yy++) for (let xx = -1; xx < 2; xx++) m[I(x + xx, y + yy)] = '#';
    m[c] = 'A'; m[c + off[d]] = 'D';
    const o = c + 2 * off[d], ox = o % w, oy = o / w | 0;
    if (ox < 1 || oy < 1 || ox > w - 2 || oy > h - 2) return null;
    m[o] = '.';
  }
  const free = () => { const r = []; m.forEach((c, i) => c === '.' && r.push(i)); return r; };
  const near = i => off.some(o => m[i + o] === '#');
  const take = (ch, ok) => { const f = free().filter(ok); if (!f.length) return false; m[f[ri(f.length)]] = ch; return true; };
  // Seal unreachable pockets.
  const f0 = free(); if (!f0.length) return null;
  const seen = new Set([f0[ri(f0.length)]]);
  for (const i of seen) for (const o of off) if (m[i + o] === '.') seen.add(i + o);
  if (seen.size < f0.length * .7) return null;
  for (const i of f0) if (!seen.has(i)) m[i] = '#';
  const beam = types => {
    for (let t = 0; t < 30; t++) {
      const f = free(), i = f[ri(f.length)], v = R() < .5, o = v ? w : 1; let a = i, b = i;
      while (m[a - o] === '.') a -= o; while (m[b + o] === '.') b += o;
      const n = (b - a) / o + 1; if (m[a - o] !== '#' || m[b + o] !== '#' || n < 2 || n > 6) continue;
      for (let q = a; q <= b; q += o) m[q] = types[v ? 0 : 1]; return;
    }
  };
  for (let i = sp.beams; i--;) beam('vh');
  for (let i = sp.cross; i--;) beam('VH');
  if (!take('P', i => m[i + w] === '#')) return null;
  const p = m.indexOf('P'), far = (i, d) => Math.abs(i % w - p % w) + Math.abs((i / w | 0) - (p / w | 0)) >= d;
  if (!take('E', i => near(i) && far(i, 3))) return null;
  for (let i = sp.arts - sp.door; i-- > 0;) if (!take('A', i => near(i) && far(i, 3))) return null;
  if (sp.door && !take('K', i => near(i) && far(i, 2))) return null;
  if (!take('$', near)) return null;
  for (let i = sp.guards; i--;) take(R() < .5 ? 'g' : 'q', i => m[i + w] === '#' && far(i, 5));
  for (let i = sp.mags; i--;) { const d = ri(4); take(String(d + 1), i => m[i + off[d]] === '#' && far(i, 5)); }
  for (let i = sp.crates; i--;) take('C', i => m[i + w] === '#' && far(i, 2));
  for (let i = sp.haz; i--;) take('x', i => near(i) && far(i, 2));
  return { w, map: m.join('') };
}

// Draft many rooms, prove each one solvable, and keep the best fit.
function generate(sp, seed, { tries = 12, cap = 6000 } = {}) {
  const R = rng(seed); let best = null, bs = -1e9;
  for (let t = 0, good = 0; (t < tries * 40 && good < tries) && !(best && t > tries * 20); t++) {
    const lv = draft(sp, R); if (!lv) continue;
    const L = parse(lv), r = solve(L, begin(L), { cap }); if (!r || !r.full) continue;
    good++;
    let s = begin(L), shifts = 0, kos = 0;
    for (const a of r.path) { s = step(L, s, a); shifts += s.ev.shift ? 1 : 0; kos += s.ev.kos; }
    const waits = r.path.length - new Set(r.path).size > 0 ? 0 : 1;
    const sc = -Math.abs(r.path.length - sp.target) * 1.5 + Math.min(shifts, 8) * .8 + Math.min(kos, 2) * 2 - waits;
    if (sc > bs) { bs = sc; best = { ...lv, par: r.path.length, bpar: r.full.length }; }
    if (sc > 3.5) break; // close to the target length, with plenty of gravity shifts
  }
  return best;
}

globalThis.GH = { parse, begin, step, solve, sight, solid, beamLive, facing, rng, specFor, generate, SIGHT };
}
