#!/usr/bin/env node
/* Checks every puzzle file in data/puzzles/ before it ships.
 * Usage: node scripts/validate-week.js [path/to/week.js ...]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const V = require(path.join(root, 'js/engine.js'));

const fileArgs = process.argv.slice(2).filter((a, i, all) => a !== '--real' && all[i - 1] !== '--real');
const files = fileArgs.length
  ? fileArgs
  : fs
      .readdirSync(path.join(root, 'data/puzzles'))
      .filter((f) => f.endsWith('.js'))
      .map((f) => path.join(root, 'data/puzzles', f));

const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let errors = 0;
let warnings = 0;
const err = (where, msg) => {
  errors++;
  console.error(`  ✗ ${where}: ${msg}`);
};
const warn = (where, msg) => {
  warnings++;
  console.warn(`  ! ${where}: ${msg}`);
};

const inPitch = (x, y) => x >= -3 && x <= 108 && y >= -3 && y <= 71;

function checkTrack(where, track, duration) {
  if (!Array.isArray(track) || track.length < 1) return err(where, 'track must be a non-empty array of [t, x, y]');
  let prev = -Infinity;
  track.forEach((k, i) => {
    if (!Array.isArray(k) || k.length !== 3 || k.some((n) => typeof n !== 'number')) {
      err(where, `keyframe ${i} must be [t, x, y] numbers`);
      return;
    }
    if (k[0] < prev) err(where, `keyframe ${i} time goes backwards (${k[0]} < ${prev})`);
    if (!inPitch(k[1], k[2])) warn(where, `keyframe ${i} is off the pitch (${k[1]}, ${k[2]})`);
    if (k[0] > duration + 0.001) warn(where, `keyframe ${i} at ${k[0]}s is after duration ${duration}s`);
    prev = k[0];
  });
}

function checkWeek(w, file) {
  const before = errors;
  const W = `week ${w.id}`;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(w.id || '')) err(W, 'id must be the puzzle date, like "2026-12-05"');
  if (file) {
    if (path.basename(file, '.js') !== w.id) warn(W, `file name should be ${w.id}.js`);
    if (!indexHtml.includes(`data/puzzles/${path.basename(file)}`)) warn(W, `index.html has no <script> tag for ${path.basename(file)}`);
  }
  ['title', 'dates'].forEach((k) => !w[k] && err(W, `missing ${k}`));
  if (!w.clubs || typeof w.clubs !== 'object') err(W, 'missing clubs');
  Object.entries(w.clubs || {}).forEach(([id, c]) => {
    ['name', 'color', 'gk'].forEach((k) => !c[k] && err(`club ${id}`, `missing ${k}`));
  });
  if (!Array.isArray(w.incidents) || w.incidents.length < 2 || w.incidents.length > 5) err(W, `needs 2–5 incidents (has ${w.incidents ? w.incidents.length : 0})`);

  const ids = new Set();
  (w.incidents || []).forEach((inc, n) => {
    const I = `incident ${n + 1} (${inc.id || 'no id'})`;
    if (!inc.id) err(I, 'missing id');
    if (ids.has(inc.id)) err(I, 'duplicate id');
    ids.add(inc.id);
    ['title', 'onField'].forEach((k) => !inc[k] && err(I, `missing ${k}`));
    if (!inc.match || !w.clubs[inc.match.home] || !w.clubs[inc.match.away]) err(I, 'match.home / match.away must be club ids from clubs');

    // question + answers
    if (!inc.question) err(I, 'missing question (e.g. "Is #9 offside?")');
    const opts = inc.options || [];
    if (opts.length < 2 || opts.length > 4) err(I, `needs 2–4 options (has ${opts.length})`);
    const oids = new Set();
    opts.forEach((o, k) => {
      if (!o.id || !o.label) err(I, `option ${k + 1} needs id and label`);
      if (oids.has(o.id)) err(I, `duplicate option id "${o.id}"`);
      oids.add(o.id);
      if (o.icon && !V.ICONS.includes(o.icon)) err(I, `option "${o.id}" icon must be one of ${V.ICONS.join(', ')}`);
    });

    // scoring
    const pts = inc.points || {};
    Object.keys(pts).forEach((k) => {
      if (!oids.has(k)) err(I, `points has "${k}", which is not an option id`);
      if (typeof pts[k] !== 'number' || pts[k] < 0 || pts[k] > 100) err(I, `points.${k} must be 0–100`);
    });
    if (!Object.values(pts).includes(100)) err(I, 'at least one option must score 100 (the correct answer)');

    // crispness: a question should read at a glance
    if (inc.question && inc.question.length > 40) warn(I, `question is ${inc.question.length} characters; aim for 40 or fewer`);
    opts.forEach((o) => o.label && o.label.length > 26 && warn(I, `answer "${o.label}" is ${o.label.length} characters; aim for 26 or fewer`));
    if (inc.reveal !== undefined && typeof inc.reveal !== 'boolean') err(I, 'reveal must be true or false');
    if (!Array.isArray(inc.sources) || !inc.sources.length) warn(I, 'no sources listed for this verdict');
    (inc.sources || []).forEach((x) => { if (!x.name || !/^https:\/\//.test(x.url || '')) err(I, 'each source needs a name and an https url'); });

    // verdict
    if (!inc.verdict) err(I, 'missing verdict');
    else ['headline', 'law', 'explanation'].forEach((k) => !inc.verdict[k] && err(I, `verdict.${k} missing`));

    // format
    if (inc.format === 'text') {
      if (!Array.isArray(inc.text) || !inc.text.length) err(I, 'text incidents need text: [paragraphs]');
    } else if (inc.format === 'replay') {
      const r = inc.replay;
      if (!r) return err(I, 'replay incidents need replay: {...}');
      if (!(r.duration > 0)) err(I, 'replay.duration must be > 0');
      ['x', 'y', 'w', 'h'].forEach((k) => typeof (r.view || {})[k] !== 'number' && err(I, `replay.view.${k} missing`));
      const eids = new Set();
      (r.entities || []).forEach((e) => {
        if (eids.has(e.id)) err(I, `duplicate entity id ${e.id}`);
        eids.add(e.id);
        if (e.role !== 'ref' && !['home', 'away'].includes(e.side)) err(I, `entity ${e.id} needs side "home" or "away"`);
        checkTrack(`${I} · ${e.id}`, e.track, r.duration);
      });
      checkTrack(`${I} · ball`, r.ball, r.duration);
      (r.links || []).forEach((l) => {
        if (!eids.has(l.a) || !eids.has(l.b)) err(I, `link refers to unknown entity ${l.a}/${l.b}`);
      });
      if (r.offsideCheck) {
        const oc = r.offsideCheck;
        if (typeof oc.t !== 'number') err(I, 'offsideCheck.t missing');
        (oc.lines || []).forEach((ln) => {
          if (!['defender', 'attacker', 'ignored'].includes(ln.kind)) err(I, `offside line kind "${ln.kind}" invalid`);
        });
        if (oc.zoom) {
          const a1 = r.view.h / r.view.w;
          const a2 = oc.zoom.h / oc.zoom.w;
          if (Math.abs(a1 - a2) > 0.01) warn(I, `offsideCheck.zoom aspect (${a2.toFixed(3)}) should match view aspect (${a1.toFixed(3)}); h = ${(oc.zoom.w * a1).toFixed(2)}`);
        }
      }
    } else {
      err(I, 'format must be "replay" or "text"');
    }
  });
  if (errors === before) console.log(`  ✓ ${w.incidents.length} incidents OK`);
}

for (const file of files) {
  const rel = path.relative(root, file);
  console.log(`\n${rel}`);
  const before = V.puzzles.length;
  try {
    vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: file });
  } catch (e) {
    err(rel, `does not run: ${e.message}`);
    continue;
  }
  if (V.puzzles.length !== before + 1) {
    err(rel, 'must call VARRoom.addPuzzle({...}) exactly once');
    continue;
  }
  checkWeek(V.puzzles.find((w) => w.__file === undefined && (w.__file = rel)), file);
}

// The daily pool: every incident must pass the same checks, so check enough days to see each one.
// --real <dir> points at the build output that holds data/daily/real.js (the deploy passes _site).
const poolFile = path.join(root, 'data/daily/pool.js');
const realAt = process.argv.indexOf('--real');
const realFile = path.join(realAt > -1 ? path.resolve(process.argv[realAt + 1]) : root, 'data/daily/real.js');
if (fs.existsSync(poolFile)) {
  console.log('\ndata/daily/pool.js' + (fs.existsSync(realFile) ? ' + ' + path.relative(root, realFile) : ' (no real pool found)'));
  vm.runInThisContext(fs.readFileSync(poolFile, 'utf8'), { filename: poolFile });
  if (fs.existsSync(realFile)) vm.runInThisContext(fs.readFileSync(realFile, 'utf8'), { filename: realFile });
  // Every incident in each pool passes the puzzle checks (in groups of 5).
  ['fictional', 'real'].forEach((kind) => {
    const pool = V.pools[kind];
    if (!pool) return;
    for (let i = 0; i < pool.incidents.length; i += 5) {
      checkWeek({ id: '2026-12-06', title: `${kind} pool`, dates: kind, clubs: pool.clubs, incidents: pool.incidents.slice(i, i + 5) }, null);
    }
  });
  // The schedule: 5 a day, and no incident repeats within the first cycle
  // (13 days mixed with the real pool; 8 days when only the fictional pool is there).
  const seen = new Set();
  for (let k = 0; k < (V.pools.real ? 14 : 8); k++) {
    const d = new Date('2026-12-06T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + k);
    const p = V.dailyPuzzle(d.toISOString().slice(0, 10));
    if (!p) { err('pool', 'no daily puzzle generated'); break; }
    if (p.incidents.length !== 5) err('pool', `${p.id} has ${p.incidents.length} incidents`);
    if (k >= 1) p.incidents.forEach((i) => { if (seen.has(i.poolId)) err('pool', `${i.poolId} repeats within the first cycle (${p.id})`); seen.add(i.poolId); });
  }
}

console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
