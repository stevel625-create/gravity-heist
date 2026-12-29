// Screens, input, animation and saving.
{
// Store builds have no shop and no ads until commerce.js is real. The casino is earned instead.
const SHOP = !globalThis.RELEASE, CASINO_AT = 100;
const $ = i => document.getElementById(i), { CHAPTERS, CASINO, CREW, SKINS, at, ang } = ART, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lvl = ([w, par, bpar, map]) => ({ w, par, bpar, map }), CAMP = PACKS.campaign;

// ---------- saving: this browser at once, and the player's own cloud slot when signed in
const KEY = 'gravity-heist-1';
const fresh = () => ({ ts: 0, cash: 0, stars: { campaign: [], casino: [] }, crew: 'vesper', skin: 'night', own: ['vesper', 'night'], packs: [], gear: { rewind: 1, hint: 1, glove: 0, emp: 0 }, mute: false, open: false, daily: '' });
let S = fresh(), cloud = null, timer = 0;
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
function save() {
  S.ts = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  if (cloud) { clearTimeout(timer); timer = setTimeout(() => cloud.set(JSON.parse(JSON.stringify(S))).catch(() => {}), globalThis.NATIVE ? 0 : 1500); }
}
function merge(o) {
  const a = o.ts > S.ts ? o : S, b = a === S ? o : S, m = { ...fresh(), ...a, stars: {} };
  for (const k of ['campaign', 'casino']) { const x = a.stars?.[k] || [], y = b.stars?.[k] || []; m.stars[k] = Array.from({ length: Math.max(x.length, y.length) }, (_, i) => (x[i] || 0) | (y[i] || 0)); }
  for (const k of ['own', 'packs']) m[k] = [...new Set([...(a[k] || []), ...(b[k] || [])])];
  m.gear = { ...a.gear }; for (const k in b.gear) m.gear[k] = Math.max(m.gear[k] || 0, b.gear[k]);
  return m;
}
(async () => {
  try {
    if (globalThis.NATIVE) { const o = await NATIVE.load(); if (o) S = merge(o); cloud = { set: NATIVE.save }; if (S.ts) save(); if (!P) home(); return; }
    const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]), id = await user?.id(); if (!db || !id) return;
    const ref = db.doc('data/users/' + id + '/save'), snap = await ref.get();
    if (!snap.exists && snap.metadata?.fromCache) return;
    if (snap.exists) S = merge(JSON.parse(JSON.stringify(snap.data())));
    cloud = ref; if (S.ts) save(); if (!P) home();
  } catch {}
})();

// ---------- sound
let ac = null;
const tone = (f, d = .1, type = 'triangle', to = f, v = .12, wait = 0) => {
  if (S.mute) return;
  try { ac ??= new AudioContext(); const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch {}
};
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
const chord = (...n) => n.forEach((f, i) => tone(f, .3, 'triangle', f, .12, i * .09));

// ---------- dialogs
const dlg = $('dlg'); let settle = null;
function ask(title, html, acts) {
  if (settle) { const s = settle; settle = null; s(null); }
  if (dlg.open) dlg.close();
  dlg.innerHTML = `<h2>${title}</h2>${html}<div class="row">${acts.map((a, i) => `<button class="${i ? 'alt' : 'go'}" data-i="${i}" ${a[2] ? 'disabled' : ''}>${a[0]}</button>`).join('')}</div>`;
  dlg.showModal(); dlg.querySelector('.row button:enabled')?.focus();
  return new Promise(ok => { settle = ok; dlg.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { settle = null; dlg.close(); ok(acts[b.dataset.i][1]); }); });
}
const close = () => { const s = settle; settle = null; dlg.close(); s?.(null); };
dlg.addEventListener('cancel', e => { e.preventDefault(); if (!P || !(P.s.dead || P.s.out)) close(); });

// ---------- theme
const lum = h => [1, 3, 5].reduce((s, i, k) => s + parseInt(h.slice(i, i + 2), 16) * [.3, .59, .11][k], 0);
function theme(c) { const r = document.documentElement.style; ['--wall', '--room', '--shade', '--ac'].forEach((k, i) => r.setProperty(k, c[i])); r.setProperty('--on', lum(c[3]) > 130 ? '#1b151d' : '#fff'); }

// ---------- a view plays one level on one canvas
const crewNow = () => CREW.find(c => c.id === S.crew), skinNow = () => SKINS.find(c => c.id === S.skin);
function view(cv, L, colors, shape, who) {
  const g = cv.getContext('2d'); let W = 0, H = 0, u = 1, bg = null, anim = null, bits = [], walk = 0, face = 1, shake = 0;
  const v = { s: GH.begin(L), a: 0, hints: [], busy: () => !!anim };
  let shown = 0;
  const fit = () => {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); if (!r.width || !r.height) return;
    W = cv.width = r.width * dpr; H = cv.height = r.height * dpr; u = Math.min(W / (L.w - .9), H / (L.h - .9));
    bg = document.createElement('canvas'); bg.width = W; bg.height = H; const b = bg.getContext('2d'); place(b); ART.room(b, L, colors);
  };
  const place = c => { c.translate((W - L.w * u) / 2, (H - L.h * u) / 2); c.scale(u, u); };
  const XY = i => [i % L.w, i / L.w | 0], mix = (a, b, k) => { const p = XY(a), q = XY(b); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
  const burst = (i, c, n = 12) => { if (calm) return; const [x, y] = XY(i); for (; n--;) { const a = Math.random() * 6.3, s = 1 + Math.random() * 3; bits.push({ x: x + .5, y: y + .5, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: .5, c }); } };
  v.go = (n, act, done) => {
    const o = v.s, e = n.ev; v.hints = [];
    if (act < 4 && act !== o.g && act !== (o.g + 2) % 4) face = act === (o.g + 3) % 4 ? 1 : -1;
    const d = (a, b) => { const p = XY(a), q = XY(b); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); };
    const far = Math.max(e.fall.length, ...o.crates.map((c, i) => d(c, n.crates[i])), ...o.guards.map((c, i) => d(c.p, e.gmid[i])), e.shift ? .6 : 0);
    const T1 = e.walk >= 0 ? 105 : 0, T2 = far ? 70 + 75 * Math.sqrt(far) : 0, T3 = n.guards.length ? (T2 ? 90 : Math.max(0, 105 - T1)) : 0;
    anim = { o, n, e, T1, T2, T3, t0: performance.now(), mid: e.walk >= 0 ? e.walk : o.p, da: ((n.g - o.g + 6) % 4 - 2) * Math.PI / 2, a0: shown, fx: 0, done };
    if (e.shift) tone(220, .22, 'sine', n.g === 2 ? 520 : 130, .16); else if (e.walk >= 0) tone(170, .04, 'square', 120, .03);
  };
  v.set = s => { v.s = s; anim = null; shown = ang(s.g); v.hints = []; };
  v.draw = now => {
    const t = now / 1000, r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return; if (Math.abs(W - Math.floor(r.width * dpr)) > 1 || Math.abs(H - Math.floor(r.height * dpr)) > 1) fit();
    let A = anim, k1 = 1, k2 = 1, k3 = 1, s = v.s, fin = null;
    if (A) {
      const e = Math.max(0, now - A.t0), c = x => Math.max(0, Math.min(1, x));
      k1 = A.T1 ? c(e / A.T1) : 1; k2 = A.T2 ? c((e - A.T1) / A.T2) ** 2 : 1; k3 = A.T3 ? (A.T2 ? c((e - A.T1 - A.T2) / A.T3) : c(e / (A.T1 + A.T3))) : 1;
      s = k2 > .02 && k1 === 1 ? A.n : A.o;
      if (k1 === 1 && !A.fx) { A.fx = 1; A.e.picks.forEach(([i, k]) => { burst(i, k === '$' ? '#3d7a3f' : colors[3]); chord(...(k === '$' ? [520, 660] : [440, 660, 880])); }); }
      if (k2 === 1 && A.fx < 2 && k1 === 1) { A.fx = 2; if (A.T2) tone(90, .12, 'sine', 50, .25); A.n.guards.forEach((o, i) => { if (o.ko && !A.o.guards[i].ko) { burst(A.e.gmid[i], '#fff6c9', 16); shake = 1; tone(300, .25, 'sawtooth', 70, .1); } }); }
      if (e >= A.T1 + A.T2 + A.T3) { v.s = s = A.n; fin = A.done; shown = ang(A.n.g); anim = null; }
      else if (k1 === 1) shown = A.a0 + A.da * Math.min(1, Math.sqrt(k2) * 1.25);
      walk = k1 < 1 ? k1 : 0;
    } else walk = 0;
    g.setTransform(1, 0, 0, 1, 0, 0); if (bg) g.drawImage(bg, 0, 0);
    shake *= .86; if (!calm && shake > .05) g.translate(Math.sin(now) * shake * u * .06, Math.cos(now * 1.3) * shake * u * .06);
    place(g); ART.fixtures(g, L, s, colors, t, shape);
    const range = who.crew.opt.sight;
    const gp = i => A ? (k3 > 0 && (k2 === 1 || !A.T2) ? mix(A.e.gmid[i], A.n.guards[i].p, k3) : mix(A.o.guards[i].p, A.e.gmid[i], k2)) : XY(s.guards[i].p);
    s.guards.forEach((o, i) => {
      if (o.ko || (A && k3 < 1 && A.T2)) return;
      const n = GH.sight(L, s, o, range).length, [x, y] = gp(i), f = ang(GH.facing(s, o)) + Math.PI / 2;
      if (n) at(g, x, y, f, () => { const q = g.createLinearGradient(.2, 0, n + .5, 0); q.addColorStop(0, 'rgba(229,20,44,.5)'); q.addColorStop(1, 'rgba(229,20,44,.2)'); g.fillStyle = q; g.beginPath(); g.moveTo(.15, -.06); g.lineTo(n + .48, -.4); g.lineTo(n + .48, .4); g.lineTo(.15, .06); g.fill(); });
    });
    s.crates.forEach((c, i) => { const [x, y] = A ? mix(A.o.crates[i], A.n.crates[i], k2) : XY(c); at(g, x, y, 0, () => ART.crate(g)); });
    s.guards.forEach((o, i) => {
      const [x, y] = gp(i), ko = o.ko && (!A || k2 === 1 || A.o.guards[i].ko), a = o.m >= 0 ? ang(o.m) : shown, moving = A && A.e.gmid[i] !== A.n.guards[i].p && k3 > 0 && k3 < 1;
      at(g, x, y, a, () => { if (o.d > 0) g.scale(-1, 1); ART.guard(g, o.m >= 0, ko, { t, walk: moving ? k3 : 0 }); });
    });
    const [x, y] = A ? (k1 < 1 ? mix(A.o.p, A.mid, k1) : mix(A.mid, A.n.p, k2)) : XY(s.p);
    at(g, x, y, shown, () => { g.scale(face, 1); if (s.dead && !A) g.rotate(-.3); ART.thief(g, who.crew, who.skin, { t, walk, fall: A && A.T2 && k1 === 1 && k2 < 1 && A.e.fall.length ? 1 : 0, lag: walk ? 1 : 0 }); });
    if (s.emp) { g.globalAlpha = .12; g.fillStyle = '#1587ff'; g.fillRect(0, 0, L.w, L.h); g.globalAlpha = 1; }
    if (v.hints.length && !A) v.hints.forEach((h, i) => { const X = s.p % L.w + .5 + (i - (v.hints.length - 1) / 2) * .62, Y = (s.p / L.w | 0) + .5 + (s.g === 0 ? -1 : 1), cx = Math.max(.6, Math.min(L.w - .6, X)); ART.E(g, cx, Y, .27, .27, '#1b151d'); g.save(); g.translate(cx, Y); g.rotate(ang(h)); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, .17); g.lineTo(-.14, -.02); g.lineTo(-.05, -.02); g.lineTo(-.05, -.16); g.lineTo(.05, -.16); g.lineTo(.05, -.02); g.lineTo(.14, -.02); g.fill(); g.restore(); });
    bits = bits.filter(b => (b.t -= 1 / 60) > 0); for (const b of bits) { b.x += b.vx / 60; b.y += b.vy / 60; g.globalAlpha = b.t * 2; ART.E(g, b.x, b.y, .06, .06, b.c); } g.globalAlpha = 1;
    fin?.();
  };
  return v;
}

// ---------- gear
const GEAR = [
  { id: 'rewind', name: 'Rewind watch', tag: 'Rewind', key: 'Z', text: 'Takes back your last turn, even after you are caught.', uses: [0, 3, 6, 12], cost: [0, 0, 250, 700] },
  { id: 'hint', name: 'Blueprint', tag: 'Hint', key: 'H', text: 'Marks the next four moves of the fastest way out.', uses: [0, 1, 2, 4], cost: [0, 0, 300, 800] },
  { id: 'glove', name: 'Gravity glove', tag: 'Glove', key: 'G', text: 'Points gravity any way you like, from anywhere. Tap it, then a direction.', uses: [0, 1, 2, 3], cost: [0, 350, 750, 1500] },
  { id: 'emp', name: 'EMP', tag: 'EMP', key: 'E', text: 'Cuts every beam in the building for six turns.', uses: [0, 1, 2, 3], cost: [0, 350, 750, 1500] }];
const supply = id => GEAR.find(x => x.id === id).uses[S.gear[id]] + (crewNow().gear?.[id] || 0) + (id !== 'rewind' && S.packs.includes('kit') ? 1 : 0);

// ---------- playing a heist
let P = null, demo = null, tab = 'heists', chap = 0;
const cur = () => { let i = 0; while (i < CAMP.length - 1 && S.stars.campaign[i]) i++; return i; };
const quota = par => par + Math.max(1, Math.round(par * .2));
function start(job, acts = []) {
  const L = GH.parse(job.lv), c = job.pack === 'casino' ? CASINO : CHAPTERS[job.ch], art = ART.artifact(job.pack === 'campaign' ? job.i : (job.i * 37 + 11) % 500);
  $('home').hidden = true; $('play').hidden = false; theme(c.c); demo = null;
  P = { job, L, art, hist: [], acts: [], used: { rewind: 0, hint: 0, glove: 0, emp: 0 }, glove: false, queue: null, s: null };
  P.v = view($('cv'), L, c.c, art.shape, { crew: crewNow(), skin: skinNow() }); P.s = P.v.s;
  for (const a of acts) { const n = GH.step(L, P.s, a, crewNow().opt); if (n.dead || n.out) break; P.hist.push(P.s); P.acts.push(a); P.s = n; if (a > 7) P.used.emp++; else if (a > 3) P.used.glove++; } P.v.set(P.s);
  $('ttl').textContent = (job.pack === 'campaign' ? job.i + 1 + '. ' : '') + art.name;
  $('tip').textContent = job.pack === 'campaign' && job.i % 50 > 2 && job.i > 5 ? '' : job.pack === 'campaign' && job.i < 4 ? ['Arrow keys or swipes move you. Take the artifact, then reach the door.', 'Press up to reverse gravity and land on the ceiling.', 'Keep walking into a wall to climb it. Then press away from your feet to jump off.', 'Three marks per heist: escape, grab the cash bag, and stay within the move limit.'][job.i] : c.tip;
  hud(); scrollTo(0, 0);
}
const moves = () => P.acts.filter(a => a < 8).length;
function hud() {
  $('mv').innerHTML = `${moves()} of ${quota(P.job.lv.par)}<span class="w"> moves</span>`; $('grav').style.transform = `rotate(${P.s.g * 90}deg)`;
  $('gear').innerHTML = GEAR.map(x => { const n = supply(x.id) - P.used[x.id]; return `<button id="g-${x.id}" class="alt" title="${x.text} (${x.key})" ${x.id === 'glove' ? `aria-pressed="${P.glove}"` : ''} ${n > 0 ? '' : 'disabled'}>${x.tag}<b>${n}</b></button>`; }).join('') + '<button id="g-restart" class="alt" title="Start again (R)">Restart</button>';
  GEAR.forEach(x => $('g-' + x.id).onclick = () => use(x.id)); $('g-restart').onclick = again;
}
const again = () => { if (P) start(P.job); };
function use(id) {
  if (!P || P.v.busy() || supply(id) - P.used[id] <= 0) return;
  if (id === 'rewind') { if (!P.hist.length) return; const a = P.acts.pop(); if (a > 7) P.used.emp--; else if (a > 3) P.used.glove--; P.s = P.hist.pop(); P.v.set(P.s); P.used.rewind++; tone(500, .2, 'sine', 200); }
  else if (P.s.dead || P.s.out) return;
  else if (id === 'glove') P.glove = !P.glove;
  else if (id === 'emp') { P.used.emp++; act(8); return; }
  else { const r = GH.solve(P.L, P.s, { bag: false, cap: 60000, opt: crewNow().opt }); if (r) { P.used.hint++; P.v.hints = r.path.slice(0, 4); tone(700, .1); } else $('tip').textContent = 'No way out from here. Rewind or restart.'; }
  hud();
}
function act(a) {
  if (!P || dlg.open || P.s.dead || P.s.out) return;
  if (P.v.busy()) { P.queue = a; return; }
  if (P.glove && a < 4) { P.glove = false; P.used.glove++; a += 4; }
  const n = GH.step(P.L, P.s, a, crewNow().opt), me = P; P.hist.push(P.s); P.acts.push(a); P.s = n; hud(); if (a === 8) tone(900, .4, 'sawtooth', 60, .08);
  P.v.go(n, a, () => { if (P !== me) return; if (n.dead) caught(n.dead); else if (n.out) won(); else if (P.queue !== null) { const q = P.queue; P.queue = null; act(q); } });
}
const WHY = { shock: ['Fried', 'That was a shock plate. It counts even when you only fall past.'], beam: ['Tripped the alarm', 'You touched a live beam. Which beams are live depends on which way gravity points.'], grab: ['Caught', 'You ran straight into a guard.'], seen: ['Spotted', 'You ended the turn in a guard\u2019s line of sight.'] };
async function caught(w) {
  P.queue = null; chord(330, 247, 165); const me = P, left = supply('rewind') - P.used.rewind;
  const r = await ask(WHY[w][0], `<p>${WHY[w][1]}</p>`, left > 0 ? [[`Rewind (${left} left)`, 'rw'], ['Restart', 're']] : [['Restart', 're'], ...(SHOP ? [['Watch an ad for 3 rewinds', 'ad']] : [])]);
  if (P !== me) return;
  if (r === 'rw') use('rewind'); else if (r === 'ad') { if (await COMMERCE.rewardedAd()) { P.used.rewind -= 3; use('rewind'); } else caught(w); } else again();
}
async function won() {
  P.queue = null; chord(440, 554, 659, 880); const { job, art } = P, me = P, q = quota(job.lv.par), got = 1 | (P.s.bonus ? 2 : 0) | (moves() <= q ? 4 : 0), book = S.stars[job.pack], old = book ? book[job.i] || 0 : 0;
  const base = 40 + (job.ch || 0) * 8, rate = crewNow().cash || 1, val = [base, 30, 25], had = job.pack === 'daily' && S.daily === job.day ? 7 : old;
  const pay = Math.round(val.reduce((s, x, i) => s + (got >> i & 1 && !(had >> i & 1) ? x : 0), 0) * rate);
  if (book) book[job.i] = old | got; if (job.pack === 'daily') S.daily = job.day; S.cash += pay; save();
  const last = job.pack !== 'campaign' ? job.pack === 'casino' && job.i < 24 ? false : true : job.i === CAMP.length - 1;
  let doubled = false;
  for (;;) {
    const p = ask(art.name, `<canvas id="prize" width="300" height="260"></canvas><ul>${[['Escaped', got & 1], ['Cash bag', got & 2], [`${moves()} moves, limit ${q}`, got & 4]].map(([n, y]) => `<li class="${y ? 'on' : ''}"><i></i>${n}<span>${y ? 'Done' : 'Missed'}</span></li>`).join('')}</ul><p>${pay ? `The fence pays <b>$${doubled ? pay * 2 : pay}</b>.` : 'You have already been paid for this one.'}</p>`,
      [last ? ['Back to heists', 'home'] : ['Next heist', 'next'], ['Replay', 're'], ...(SHOP && pay && !doubled ? [['Double it with an ad', 'ad']] : [])]);
    const g = $('prize').getContext('2d'), c = getComputedStyle(document.documentElement); g.translate(150, 130); g.scale(400, 400); g.fillStyle = c.getPropertyValue('--shade'); g.beginPath(); g.arc(0, 0, .31, 0, 7); g.fill(); ART.SHAPES[art.shape](g, c.getPropertyValue('--wall').trim(), ART.shade(c.getPropertyValue('--wall').trim()));
    const r = await p; if (P !== me) return;
    if (r === 'ad') { if (await COMMERCE.rewardedAd()) { doubled = true; S.cash += pay; save(); chord(660, 880); } continue; }
    if (r === 'next') return start({ ...job, i: job.i + 1, ch: job.pack === 'campaign' ? (job.i + 1) / 50 | 0 : job.ch, lv: lvl(PACKS[job.pack][job.i + 1]) });
    return r === 're' ? again() : home();
  }
}

// ---------- menus
const usd = n => '$' + n.toLocaleString('en-US');
const play = (pack, i) => start({ pack, i, ch: pack === 'campaign' ? i / 50 | 0 : 9, lv: lvl(PACKS[pack][i]) });
async function contract(daily) {
  const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'), seed = daily ? d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() : Math.random() * 1e9 | 0, ch = daily ? 3 + d.getDay() : 2 + seed % 6;
  ask('Casing the building', '<p>Drawing up a new floor plan and checking there is a way out.</p>', []); await new Promise(r => setTimeout(r, 60));
  let lv = null; for (let k = 0; !lv; k++) lv = GH.generate(GH.specFor(ch, .5), seed + k * 977, { tries: 5, cap: 4000 });
  close(); start({ pack: daily ? 'daily' : 'freelance', day, i: seed % 500, ch, lv });
}
const TABS = {
  heists() {
    const n = cur(), done = S.stars.campaign.filter(Boolean).length, cas = SHOP ? S.packs.includes('casino') : done >= CASINO_AT;
    const grid = (pack, from, len, max) => `<div class="lv">${Array.from({ length: len }, (_, k) => { const i = from + k, s = S.stars[pack][i] || 0, ok = S.open || i <= max || s; return `<button data-p="${pack}" data-l="${i}" class="${i === max && !s ? 'now' : ''}" ${ok ? '' : 'disabled'} aria-label="Level ${i + 1}, ${[1, 2, 4].filter(b => s & b).length} of 3 marks${ok ? '' : ', locked'}">${i + 1}<span class="dots">${[1, 2, 4].map(b => `<i class="${s & b ? 'on' : ''}"></i>`).join('')}</span></button>`; }).join('')}</div>`;
    let cm = 0; while (cm < 24 && S.stars.casino[cm]) cm++;
    return `<section id="hero" class="wrap"><div class="txt"><h1>Gravity Heist</h1><p>The guards patrol the floor. Nobody checks the ceiling. Turn the building upside down, take the artifact and get out.</p>
      <div class="row"><button class="go big" id="cont">${done ? 'Continue heist ' + (n + 1) : 'Start the first heist'}</button></div>
      <div class="row"><button class="alt" id="daily">Today\u2019s contract${S.daily === dayKey() ? ' (done)' : ''}</button><button class="alt" id="free">Random contract</button></div></div><canvas id="demo" role="img" aria-label="A thief working through a building in cutaway"></canvas></section>
      <section class="pane"><div class="wrap"><h2>${CHAPTERS[chap].name}</h2><p class="note">${CHAPTERS[chap].tip}</p><div class="chips" role="group" aria-label="Chapter">${CHAPTERS.map((c, i) => `<button data-c="${i}" aria-pressed="${i === chap}">${c.name}</button>`).join('')}</div>
      ${grid('campaign', chap * 50, 50, n)}
      <div class="row" style="margin-top:18px">${SHOP ? `<button class="alt" id="skip">Watch an ad to skip heist ${n + 1}</button>` : ''}${globalThis.RELEASE ? '' : `<button class="alt" id="open" aria-pressed="${S.open}">${S.open ? 'Lock levels again' : 'Playtest: open all levels'}</button>`}</div>
      <div class="sec"><h2>${CASINO.name}</h2><p class="note">25 ${SHOP ? 'premium' : 'bonus'} missions, two artifacts in each.${SHOP || cas ? '' : ` Opens once you have finished ${CASINO_AT} heists.`}</p>${cas ? grid('casino', 0, 25, cm) : SHOP ? '<div class="row" style="margin-top:14px"><button class="go" id="tostore">See it in the store</button></div>' : ''}</div></div></section>`;
  },
  crew: () => `<section class="pane"><div class="wrap"><h2>Pick your thief</h2><p class="note">Every heist can be finished with anyone. A specialist just makes it easier.</p><div class="cards">${CREW.map(c => { const o = S.own.includes(c.id), on = S.crew === c.id; return `<article class="${on ? 'sel' : ''}"><canvas data-crew="${c.id}" width="480" height="300" role="img" aria-label="${c.name}"></canvas><h3>${c.name}</h3><p>${c.perk}</p><button class="${on ? 'alt' : 'go'}" data-hire="${c.id}" ${on || (!o && S.cash < c.cost) ? 'disabled' : ''}>${on ? 'On the job' : o ? 'Choose' : 'Hire for ' + usd(c.cost)}</button></article>`; }).join('')}</div>
    <div class="sec"><h2>Suits</h2><div class="skins">${SKINS.map(k => { const o = S.own.includes(k.id) || (k.pack && S.packs.includes(k.pack)); return `<button data-skin="${k.id}" aria-pressed="${S.skin === k.id}" ${o || S.cash >= k.cost ? '' : 'disabled'}><span class="sw" style="background:linear-gradient(135deg,${k.c[0]} 50%,${k.c[1]} 50%)"></span>${k.name}${o ? '' : ', ' + usd(k.cost)}</button>`; }).join('')}</div></div></div></section>`,
  gear: () => `<section class="pane"><div class="wrap"><h2>Equipment</h2><p class="note">Charges refill at the start of every heist.</p><div class="cards">${GEAR.map(x => { const l = S.gear[x.id], c = x.cost[l + 1]; return `<article><h3>${x.name}</h3><p>${x.text}</p><div><p style="margin-bottom:8px"><b>${supply(x.id)}</b> per heist</p><div class="pips">${[1, 2, 3].map(k => `<i class="${k <= l ? 'on' : ''}"></i>`).join('')}</div></div><button class="go" data-up="${x.id}" ${l > 2 || S.cash < c ? 'disabled' : ''}>${l > 2 ? 'Fully upgraded' : 'Upgrade for ' + usd(c)}</button></article>`; }).join('')}</div></div></section>`,
  store: () => `<section class="pane"><div class="wrap"><h2>Store</h2><p class="note">This is a demo store. Prices are samples, nothing is charged and no real ads play.</p><div class="cards">${COMMERCE.PRODUCTS.map(p => { const o = S.packs.includes(p.id); return `<article><h3>${p.name}</h3><p><b>${p.kind}</b></p><p>${p.text}</p><button class="go" data-buy="${p.id}" ${o ? 'disabled' : ''}>${o ? 'Owned' : p.price}</button></article>`; }).join('')}<article><h3>Quick cash</h3><p><b>Rewarded ad</b></p><p>Watch one ad and pocket $100 for gear, crew and suits.</p><button class="go" id="adcash">Watch an ad</button></article></div></div></section>`
};
const dayKey = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
function home(t = tab) {
  tab = t; P = null; demo = null; $('play').hidden = true; $('home').hidden = false; theme(CHAPTERS[chap].c);
  $('cash').textContent = usd(S.cash); $('mute').textContent = S.mute ? 'Sound off' : 'Sound on';
  document.querySelectorAll('[data-tab]').forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('tab').innerHTML = TABS[t]();
  const on = (id, f) => { if ($(id)) $(id).onclick = f; }, each = (k, f) => $('tab').querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => f(b.dataset[k], b));
  on('cont', () => play('campaign', cur())); on('daily', () => contract(true)); on('free', () => contract(false)); on('tostore', () => { home('store'); scrollTo(0, 0); });
  on('open', () => { S.open = !S.open; save(); home(); });
  on('skip', async () => { if (await COMMERCE.rewardedAd()) { S.stars.campaign[cur()] = 1; save(); chap = cur() / 50 | 0; home(); } });
  on('adcash', async () => { if (await COMMERCE.rewardedAd()) { S.cash += 100; save(); chord(660, 880); home(); } });
  each('c', c => { const x = $('tab').querySelector('.chips').scrollLeft; chap = +c; home(); $('tab').querySelector('.chips').scrollLeft = x; });
  each('l', (i, b) => play(b.dataset.p, +i));
  each('hire', id => { const c = CREW.find(x => x.id === id); if (!S.own.includes(id)) { S.cash -= c.cost; S.own.push(id); chord(440, 660); } S.crew = id; save(); home(); });
  each('skin', id => { const k = SKINS.find(x => x.id === id); if (!S.own.includes(id) && !(k.pack && S.packs.includes(k.pack))) { S.cash -= k.cost; S.own.push(id); } S.skin = id; save(); home(); });
  each('up', id => { const x = GEAR.find(y => y.id === id); S.cash -= x.cost[++S.gear[id]]; save(); chord(440, 660); home(); });
  each('buy', async id => { if (await COMMERCE.buy(COMMERCE.PRODUCTS.find(p => p.id === id))) { S.packs.push(id); save(); chord(440, 660, 880); home(); } });
  if (t === 'heists') attract();
}
// The title screen plays a real level, solved by the same search that checks every level.
function attract() {
  const lv = lvl(CAMP[DEMO]), L = GH.parse(lv), c = CHAPTERS[chap].c, v = view($('demo'), L, c, 'crown', { crew: CREW[0], skin: skinNow() }), path = GH.solve(L).full;
  demo = { v, path, L, i: 0, next: performance.now() + 900 };
}
const DEMO = 388;
function frame(now) {
  requestAnimationFrame(frame);
  if (P) { P.v.draw(now); return; }
  if (demo) {
    if (!calm && !demo.v.busy() && now > demo.next && !dlg.open) {
      if (demo.i >= demo.path.length) { demo.v.set(GH.begin(demo.L)); demo.i = 0; demo.next = now + 900; }
      else { const a = demo.path[demo.i++], m = S.mute; S.mute = true; demo.v.go(GH.step(demo.L, demo.v.s, a), a, () => { demo.next = performance.now() + (demo.i >= demo.path.length ? 1400 : 190); }); S.mute = m; }
    }
    const m = S.mute; S.mute = true; demo.v.draw(now); S.mute = m;
  }
  document.querySelectorAll('[data-crew]').forEach(cv => { const g = cv.getContext('2d'), r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; cv.width = r.width * 2; cv.height = r.height * 2; g.translate(cv.width / 2, cv.height / 2 - 4); g.scale(270, 270); ART.B(g, -2, .5, 4, .1, 0, getComputedStyle(cv).color); g.translate(0, .04); ART.thief(g, CREW.find(c => c.id === cv.dataset.crew), skinNow(), { t: calm ? 1 : now / 1000 }); });
}

// ---------- input
const KEYS = { ArrowDown: 0, ArrowLeft: 1, ArrowUp: 2, ArrowRight: 3, KeyS: 0, KeyA: 1, KeyW: 2, KeyD: 3 };
addEventListener('keydown', e => {
  if (!P || dlg.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = KEYS[e.code];
  if (k !== undefined) act(k); else if (e.code === 'Space') act(P.s.g); else if (e.repeat) return;
  else if (e.code === 'KeyZ') use('rewind'); else if (e.code === 'KeyR') again(); else if (e.code === 'KeyH') use('hint'); else if (e.code === 'KeyG') use('glove'); else if (e.code === 'KeyE') use('emp'); else if (e.code === 'Escape') home(); else return;
  e.preventDefault();
});
let o = null; const st = $('stage');
st.addEventListener('pointerdown', e => { o = [e.clientX, e.clientY]; st.setPointerCapture(e.pointerId); });
st.addEventListener('pointermove', e => { if (!o) return; const x = e.clientX - o[0], y = e.clientY - o[1]; if (Math.max(Math.abs(x), Math.abs(y)) < 32) return; act(Math.abs(x) > Math.abs(y) ? (x > 0 ? 3 : 1) : y > 0 ? 0 : 2); o = [e.clientX, e.clientY]; });
for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, () => o = null);
document.querySelectorAll('#pad [data-a]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); act(b.dataset.a === 'w' ? P.s.g : +b.dataset.a); }));
$('back').onclick = () => { if (P.job.pack === 'campaign') chap = P.job.ch; home(); };
$('mute').onclick = () => { S.mute = !S.mute; save(); $('mute').textContent = S.mute ? 'Sound off' : 'Sound on'; };
document.querySelector('[data-tab=store]').hidden = !SHOP;
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => home(b.dataset.tab));

// Hardware back: true when the game used it, false when the app should step aside.
function back() {
  if (dlg.open) { if (P && (P.s.dead || P.s.out)) home(); close(); }
  else if (P) $('back').click(); else if (tab !== 'heists') home('heists'); else return false;
  return true;
}
globalThis.GAME = { ask, close, back, get state() { return P && { s: P.s, job: P.job, acts: P.acts }; } };
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ tab, chap, job: P && P.job, acts: P && !P.s.dead && !P.s.out ? P.acts : [] }));
const boot = d => { chap = d?.chap ?? cur() / 50 | 0; home(d?.tab || 'heists'); if (d?.job) start(d.job, d.acts); };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
requestAnimationFrame(frame);
}
