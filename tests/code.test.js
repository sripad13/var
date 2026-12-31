// Runs leaderboard/Code.gs against a fake Google Sheet. Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load(todayUtc) {
  const sheets = {};
  const cache = {};
  const props = {};
  let lockFree = true;
  const mkSheet = () => {
    const rows = [];
    return {
      rows,
      appendRow: (r) => rows.push(r.slice()),
      setFrozenRows() {},
      getDataRange: () => ({ getValues: () => rows.map((r) => r.map((c) => (typeof c === 'string' && c[0] === "'" ? c.slice(1) : c))) }),
    };
  };
  const ctx = {
    SpreadsheetApp: { getActive: () => ({ getSheetByName: (n) => sheets[n] || null, insertSheet: (n) => (sheets[n] = mkSheet()) }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => lockFree, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t) => ({ t, setMimeType() { return this; } }) },
    Utilities: { formatDate: (d) => todayUtc || d.toISOString().slice(0, 10) },
    JSON, Date, Math, String, Number, Object,
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'leaderboard', 'Code.gs'), 'utf8'), ctx);
  const post = (d) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(d) } }).t);
  const get = (parameter) => JSON.parse(ctx.doGet({ parameter }).t);
  ctx.__rows = (rows) => { ctx.sheet_(); rows.forEach((r) => sheets.Scores.rows.push(r)); };
  const clearCache = () => { for (const k in cache) delete cache[k]; };
  return { post, get, sheets, clearCache, setLock: (v) => { lockFree = v; }, seed: ctx.__rows };
}

const pad = (n) => String(n).padStart(2, '0');
const today = (() => { const d = new Date(); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; })();
const dev = (n) => String(n).repeat(16).slice(0, 16).replace(/[^a-f0-9]/g, 'a');
const score = (o) => Object.assign({ type: 'score', day: today, name: 'Sam', country: 'India', x: '', total: 420, correct: 3, answered: 5, device: 'aaaaaaaaaaaaaaaa' }, o);
// a past day's row: [time, day, name, total, country, x, device, correct, answered]
const past = (day, device, correct, name) => [new Date(day + 'T10:00:00Z'), day, name || 'Old', 300, 'India', '', device, correct, 5];

test('ranks by share of correct calls across all days', () => {
  const lb = load('2026-12-07');
  assert.strictEqual(lb.post(score({ correct: 3 })).rank, 1);
  const r = lb.post(score({ name: 'Ana', correct: 5, total: 700, device: 'bbbbbbbbbbbbbbbb' }));
  assert.strictEqual(r.rank, 1);
  lb.clearCache();
  const top = lb.get({ board: 'all' });
  assert.deepStrictEqual(top.map((t) => [t.name, t.pct]), [['Ana', 100], ['Sam', 60]]);
  assert.ok(!('device' in top[0]), 'device ids are never returned');
});

test('adds up every day a player has played', () => {
  const lb = load('2026-12-07');
  lb.seed([past('2026-11-20', 'aaaaaaaaaaaaaaaa', 5), past('2026-11-21', 'aaaaaaaaaaaaaaaa', 4)]);
  const r = lb.post(score({ correct: 3 }));
  assert.strictEqual(r.days, 3);
  assert.deepStrictEqual([r.top[0].correct, r.top[0].answered, r.top[0].pct], [12, 15, 80]);
  assert.strictEqual(r.top[0].name, 'Sam', 'latest name is shown');
});

test('from the qualify date, only players with 5+ days make the board', () => {
  const lb = load('2026-12-14');
  ['2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25'].forEach((d) => lb.seed([past(d, 'aaaaaaaaaaaaaaaa', 2), past(d, 'cccccccccccccccc', 5)]));
  const sam = lb.post(score({ correct: 2, total: 250 }));
  assert.strictEqual(sam.minDays, 5);
  assert.strictEqual(sam.rank, 1, 'Sam has 5 days now');
  const newbie = lb.post(score({ name: 'Newbie', correct: 5, total: 700, device: 'bbbbbbbbbbbbbbbb' }));
  assert.strictEqual(newbie.rank, null);
  assert.deepStrictEqual(newbie.top.map((t) => t.name), ['Sam'], 'C has only 4 days, Newbie 1');
});

test('one result per device per day; first one counts', () => {
  const lb = load('2026-12-10'); // before the board asks for 5 days
  lb.post(score({ correct: 1, total: 100 }));
  const again = lb.post(score({ correct: 5, total: 700 }));
  assert.strictEqual(again.already, true);
  assert.strictEqual(again.top[0].correct, 1);
  assert.strictEqual(lb.sheets.Scores.rows.length, 2);
});

test('rejects impossible scores, old days and missing fields', () => {
  const lb = load();
  assert.strictEqual(lb.post(score({ total: 751 })).ok, false);
  assert.strictEqual(lb.post(score({ total: -1 })).ok, false);
  assert.strictEqual(lb.post(score({ day: '2020-01-01' })).ok, false);
  assert.strictEqual(lb.post(score({ country: '' })).ok, false);
  assert.strictEqual(lb.post(score({ device: 'nope' })).ok, false);
  assert.strictEqual(lb.post(score({ name: 'fuuuck' })).ok, false);
  assert.strictEqual(lb.post(score({ correct: 6, answered: 5 })).ok, false);
  assert.strictEqual(lb.post(score({ correct: 1, total: 400 })).ok, false, 'points need correct calls');
});

test('names starting with = are stored as text, not formulas', () => {
  const lb = load();
  lb.post(score({ name: '=HYPERLINK(1)' }));
  assert.strictEqual(lb.sheets.Scores.rows[1][2][0], "'");
});

test('counts votes per incident and returns them', () => {
  const lb = load();
  const v = (device, option) => lb.post({ type: 'vote', set: 'pl2627', incident: 'r10-002', option, device });
  v('aaaaaaaaaaaaaaaa', 'yes');
  v('bbbbbbbbbbbbbbbb', 'yes');
  const r = v('cccccccccccccccc', 'no');
  assert.deepStrictEqual(r.counts, { yes: 2, no: 1 });
  assert.deepStrictEqual(lb.get({ set: 'pl2627', ids: 'r10-002,r01-001' }), { 'r10-002': { yes: 2, no: 1 }, 'r01-001': {} });
});

test('a device voting twice quickly counts once', () => {
  const lb = load();
  const v = () => lb.post({ type: 'vote', set: today, incident: `${today}-1`, option: 'pen', device: 'aaaaaaaaaaaaaaaa' });
  v();
  assert.deepStrictEqual(v().counts, { pen: 1 });
});

test('rejects bad vote input', () => {
  const lb = load();
  assert.strictEqual(lb.post({ type: 'vote', set: 'x', incident: 'a', option: 'b', device: 'aaaaaaaaaaaaaaaa' }).ok, false);
  assert.strictEqual(lb.post({ type: 'vote', set: 'pl2627', incident: '<script>', option: 'b', device: 'aaaaaaaaaaaaaaaa' }).ok, false);
});

test('player sign-ups are stored, emails never returned', () => {
  const lb = load();
  assert.strictEqual(lb.post({ type: 'player', name: 'Sam', country: 'India', email: 'sam@example.com' }).ok, true);
  assert.strictEqual(lb.sheets.Players.rows[1][4], 'sam@example.com');
  assert.strictEqual(lb.post({ type: 'player', name: 'Sam', country: '', email: '' }).ok, false);
});

test('busy sheet reports busy', () => {
  const lb = load();
  lb.setLock(false);
  assert.strictEqual(lb.post(score()).error, 'busy');
});

const setRes = (o) => Object.assign({ type: 'set', set: 'var-mistakes-pl2627', name: 'Sam', country: 'India', x: '', correct: 7, answered: 11, device: 'aaaaaaaaaaaaaaaa' }, o);

test('VAR mistakes board is separate and ranks by calls right', () => {
  const lb = load('2026-12-10'); // before the board asks for 5 days
  lb.post(score({ correct: 5, total: 700 }));
  assert.strictEqual(lb.post(setRes()).rank, 1);
  const r = lb.post(setRes({ name: 'Ana', correct: 9, device: 'bbbbbbbbbbbbbbbb' }));
  assert.strictEqual(r.rank, 1);
  lb.clearCache();
  assert.deepStrictEqual(lb.get({ board: 'var-mistakes-pl2627' }).map((t) => [t.name, t.correct]), [['Ana', 9], ['Sam', 7]]);
  assert.deepStrictEqual(lb.get({ board: 'all' }).map((t) => t.name), ['Sam'], 'daily board unchanged');
});

test('VAR mistakes: first full attempt counts', () => {
  const lb = load();
  lb.post(setRes({ correct: 4 }));
  const again = lb.post(setRes({ correct: 11 }));
  assert.strictEqual(again.already, true);
  assert.strictEqual(again.mine.correct, 4);
  assert.strictEqual(lb.sheets.Sets.rows.length, 2);
});

test('VAR mistakes: unknown pages and bad results are refused', () => {
  const lb = load();
  assert.strictEqual(lb.post(setRes({ set: 'made-up-page' })).ok, false);
  assert.strictEqual(lb.post(setRes({ correct: 12 })).ok, false);
  assert.strictEqual(lb.post(setRes({ country: '' })).ok, false);
  assert.deepStrictEqual(lb.get({ board: 'made-up-page' }), [], 'unknown board falls back to the (empty) daily board');
});
