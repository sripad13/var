// Runs leaderboard/Code.gs against a fake Google Sheet. Run: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load() {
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
    JSON, Date, Math, String, Number, Object,
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'leaderboard', 'Code.gs'), 'utf8'), ctx);
  const post = (d) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(d) } }).t);
  const get = (parameter) => JSON.parse(ctx.doGet({ parameter }).t);
  const clearCache = () => { for (const k in cache) delete cache[k]; };
  return { post, get, sheets, clearCache, setLock: (v) => { lockFree = v; } };
}

const pad = (n) => String(n).padStart(2, '0');
const today = (() => { const d = new Date(); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; })();
const dev = (n) => String(n).repeat(16).slice(0, 16).replace(/[^a-f0-9]/g, 'a');
const score = (o) => Object.assign({ type: 'score', day: today, name: 'Sam', country: 'India', x: '', total: 420, device: 'aaaaaaaaaaaaaaaa' }, o);

test('saves a score and ranks the day', () => {
  const lb = load();
  assert.deepStrictEqual(lb.post(score()).rank, 1);
  const r = lb.post(score({ name: 'Ana', total: 600, device: 'bbbbbbbbbbbbbbbb' }));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.rank, 1);
  lb.clearCache();
  const top = lb.get({ day: today });
  assert.deepStrictEqual(top.map((t) => t.name), ['Ana', 'Sam']);
  assert.ok(!('device' in top[0]), 'device ids are never returned');
});

test('one score per device per day; first one counts', () => {
  const lb = load();
  lb.post(score({ total: 300 }));
  const again = lb.post(score({ total: 700 }));
  assert.strictEqual(again.already, true);
  lb.clearCache();
  assert.strictEqual(lb.get({ day: today })[0].total, 300);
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
