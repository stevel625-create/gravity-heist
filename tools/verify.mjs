// Independently re-solves every shipped level and checks its recorded move counts.
//   node tools/verify.mjs
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import '../engine.js';
import '../levels.js';
const { parse, solve, begin, step } = globalThis.GH;
const all = Object.entries(globalThis.PACKS).flatMap(([id, ls]) => ls.map((l, i) => [id, i, l]));
if (isMainThread) {
  const n = availableParallelism(), bad = [], maps = new Set(all.map(a => a[2][3])), by = {};
  await Promise.all(Array.from({ length: n }, (_, w) => new Promise((ok, no) => {
    const k = new Worker(new URL(import.meta.url), { workerData: { w, n } });
    k.on('message', m => { bad.push(...m); }); k.on('error', no); k.on('exit', ok);
  })));
  for (const [id, i, l] of all) { const k = id + ' ' + (i / 50 | 0); (by[k] ??= []).push(l[1]); }
  for (const k in by) console.log(k.padEnd(12), 'n', by[k].length, 'moves', Math.min(...by[k]), '-', Math.max(...by[k]), 'mean', (by[k].reduce((a, b) => a + b) / by[k].length).toFixed(1));
  console.log(all.length + ' levels, ' + maps.size + ' distinct, ' + bad.length + ' failures', bad.slice(0, 10));
  process.exit(bad.length || maps.size < all.length ? 1 : 0);
} else {
  const bad = [];
  all.forEach(([id, i, [w, par, bpar, map]], x) => {
    if (x % workerData.n !== workerData.w) return;
    const L = parse({ w, map }), r = solve(L, begin(L), { cap: 1e6 }), play = p => p.reduce((s, a) => step(L, s, a), begin(L));
    if (!r?.full || r.path.length !== par || r.full.length !== bpar || !play(r.path).out || !play(r.full).bonus) bad.push(id + ' ' + (i + 1));
  });
  parentPort.postMessage(bad);
}
