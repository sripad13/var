/**
 * VAR Room – leaderboard and fan-vote backend (Google Apps Script), same setup as
 * the Chelsea, Arsenal and Man United games.
 *
 * Setup:
 * 1. Create a new Google Sheet (e.g. "VAR Room leaderboard").
 * 2. Extensions → Apps Script. Replace the contents of Code.gs with this file. Save.
 * 3. Deploy → New deployment → type "Web app".
 *      Execute as: Me
 *      Who has access: Anyone
 *    Click Deploy, authorise, and copy the Web app URL (ends in /exec).
 * 4. Put that URL in lbUrl in js/config.js.
 *
 * Daily results land in a "Scores" tab (one row per player per day). Delete a row to remove a result.
 * The leaderboard ranks players by the share of correct calls across every daily quiz they played.
 * From QUALIFY_FROM onwards only players with MIN_DAYS or more days count (switches on by itself).
 * Player sign-ups (name, country, X, email) land in a private "Players" tab. Emails are never returned.
 * Quiz pages with their own board (SETS below, e.g. the VAR mistakes page) land in a "Sets" tab:
 * one row per player per quiz, first full attempt only, ranked by calls right.
 * Fan votes are counted in Script Properties (File → Project properties), one counter per incident.
 *
 * After editing: Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy.
 * That keeps the same URL. Tests: `npm test` from the repo root.
 *
 * API (all JSON; POST bodies are sent as text/plain so browsers skip the CORS preflight):
 *   GET  ?board=all                              → daily game: top 50 [{ name, country, x, pct, correct, answered, days }]
 *   GET  ?board=<set>                            → that quiz page: top 50 [{ name, country, x, correct, answered }]
 *   GET  ?set=<set>&ids=a,b,c                    → { a: { opt: n, ... }, ... }
 *   POST { type: 'player', name, country, x, email }
 *   POST { type: 'score', day, name, country, x, total, correct, answered, device }
 *        → { ok, rank, days, minDays, top }   (rank is null until the player has MIN_DAYS days)
 *   POST { type: 'set', set, name, country, x, correct, answered, device } → { ok, rank, already, top }
 *   POST { type: 'vote', set, incident, option, device }        → { ok, counts: { opt: n } }
 */

const SHEET_NAME = 'Scores';
const TOP_N = 50;
const TOP_CACHE_SECONDS = 30;
const MAX_TOTAL = 750; // 5 incidents × (100 + 50 speed bonus)
const HEADERS = ['time', 'day', 'name', 'total', 'country', 'x', 'device', 'correct', 'answered'];
const MIN_DAYS = 5;
const QUALIFY_FROM = '2026-12-14'; // a week after launch; before this, everyone with one day counts
const PLAYERS_SHEET = 'Players';
const PLAYER_HEADERS = ['time', 'name', 'country', 'x', 'email'];
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
// Quiz pages with their own leaderboard. Add a page's name here to give it one.
const SETS = ['var-mistakes-pl2627'];
const SETS_SHEET = 'Sets';
const SET_HEADERS = ['time', 'set', 'name', 'correct', 'answered', 'country', 'x', 'device'];
const SET_RE = /^(\d{4}-\d{2}-\d{2}|pl\d{4})$/; // a daily puzzle date, or a quiz set such as pl2627
const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const OPT_RE = /^[A-Za-z0-9_-]{1,32}$/;
const DEVICE_RE = /^[a-f0-9]{16,64}$/;

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function playersSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(PLAYERS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(PLAYERS_SHEET);
    sh.appendRow(PLAYER_HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

// Sheets runs any cell text starting with = + - @ as a formula. A leading ' stores it as plain text.
function safe_(v) { return /^[=+\-@]/.test(v) ? "'" + v : v; }
function cleanName_(v) { return String(v || '').replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20); }
function cleanCountry_(v) { const c = String(v || '').replace(/[<>"`]/g, '').trim().slice(0, 40); return /^[A-Za-zÀ-ÿ .,&()'’-]{2,40}$/.test(c) ? c : ''; }
function cleanX_(v) { const x = String(v || '').trim().replace(/^@+/, ''); return /^[A-Za-z0-9_]{1,15}$/.test(x) ? x : ''; }

// Rude-word filter for sign-up fields (same list as the other Sportzine games).
const VULGAR_WORDS_ = ['fuk', 'fck', 'sht', 'ass', 'cunt', 'cock', 'dick', 'piss', 'prick', 'tit', 'wank', 'bloody'];
const VULGAR_PARTS_ = ['fuck', 'shit', 'bitch', 'bastard', 'pussy', 'asshole', 'motherfuck', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'wanker', 'twat', 'bollocks'];
function isVulgar_(s) {
  if (!s) return false;
  const map = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i' };
  const t = String(s).toLowerCase().replace(/[013457@$!]/g, c => map[c]);
  if (t.split(/[^a-z]+/).some(w => VULGAR_WORDS_.indexOf(w) > -1)) return true;
  const flat = t.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
  return VULGAR_PARTS_.some(w => flat.indexOf(w.replace(/(.)\1+/g, '$1')) > -1);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Runs fn while holding the script lock. Returns undefined if the lock is busy.
function locked_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return undefined;
  try { return fn(); } finally { lock.releaseLock(); }
}

// ---------------------------------------------------------------- players

function savePlayer_(d) {
  const name = cleanName_(d.name), country = cleanCountry_(d.country), x = cleanX_(d.x);
  const email = String(d.email || '').trim().slice(0, 80);
  if (!name || !country) return json_({ ok: false, error: 'invalid player' });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json_({ ok: false, error: 'invalid email' });
  if (isVulgar_(name) || isVulgar_(x) || isVulgar_(email)) return json_({ ok: false, error: 'rude words not allowed' });
  const cache = CacheService.getScriptCache();
  const key = 'p:' + name.toLowerCase() + ':' + email.toLowerCase();
  if (cache.get(key)) return json_({ ok: true });
  if (!locked_(() => { playersSheet_().appendRow([new Date(), safe_(name), safe_(country), x, safe_(email)]); return true; })) {
    return json_({ ok: false, error: 'busy' });
  }
  cache.put(key, '1', 60);
  return json_({ ok: true });
}

// ---------------------------------------------------------------- daily results and the board

function allRows_() {
  return sheet_().getDataRange().getValues().slice(1)
    .filter(r => r[2] !== '' && r[6] !== '')
    .map(r => ({ t: new Date(r[0]).getTime(), day: String(r[1]), name: String(r[2]), total: Number(r[3]), country: String(r[4] || ''), x: String(r[5] || ''), device: String(r[6]), correct: Number(r[7]) || 0, answered: Number(r[8]) || 0 }));
}

function minDays_() {
  return Utilities.formatDate(new Date(), 'Etc/UTC', 'yyyy-MM-dd') >= QUALIFY_FROM ? MIN_DAYS : 1;
}

// One entry per device: correct calls ÷ calls answered over all days played; latest name shown.
function board_(rows) {
  const by = {};
  rows.forEach(r => {
    const p = by[r.device] || (by[r.device] = { device: r.device, days: 0, correct: 0, answered: 0, t: r.t, last: 0 });
    p.days += 1;
    p.correct += r.correct;
    p.answered += r.answered;
    if (r.t >= p.last) { p.last = r.t; p.name = r.name; p.country = r.country; p.x = r.x; }
    p.t = Math.min(p.t, r.t);
  });
  const min = minDays_();
  return Object.keys(by).map(k => by[k])
    .filter(p => p.answered > 0 && p.days >= min)
    .map(p => Object.assign(p, { pct: Math.round((p.correct / p.answered) * 1000) / 10 }))
    .sort((a, b) => b.pct - a.pct || b.answered - a.answered || a.t - b.t);
}

function strip_(p) { return { name: p.name, country: p.country, x: p.x, pct: p.pct, correct: p.correct, answered: p.answered, days: p.days }; }

function top_(board) {
  const cache = CacheService.getScriptCache();
  if (!board) {
    const hit = cache.get('top');
    if (hit) return JSON.parse(hit);
    board = board_(allRows_());
  }
  const top = board.slice(0, TOP_N).map(strip_);
  cache.put('top', JSON.stringify(top), TOP_CACHE_SECONDS);
  return top;
}

// The puzzle day must be today, give or take a day for time zones.
function dayOk_(day) {
  if (!DAY_RE.test(day)) return false;
  const d = new Date(day + 'T12:00:00Z').getTime();
  return Math.abs(Date.now() - d) <= 36 * 3600 * 1000;
}

function saveScore_(d) {
  const day = String(d.day || '');
  const name = cleanName_(d.name);
  const country = cleanCountry_(d.country);
  const x = cleanX_(d.x);
  const total = Math.round(Number(d.total));
  const correct = Math.round(Number(d.correct));
  const answered = Math.round(Number(d.answered));
  const device = String(d.device || '');
  const valid = dayOk_(day) && name.length >= 1 && !isVulgar_(name) && country &&
    total >= 0 && total <= MAX_TOTAL && DEVICE_RE.test(device) &&
    answered >= 1 && answered <= 5 && correct >= 0 && correct <= answered && total <= correct * 150;
  if (!valid) return json_({ ok: false, error: 'invalid score' });

  // One result per device per day: the first one counts.
  const result = locked_(() => {
    const rows = allRows_();
    const dup = rows.some(r => r.device === device && r.day === day);
    if (!dup) {
      const now = new Date();
      sheet_().appendRow([now, day, safe_(name), total, safe_(country), x, device, correct, answered]);
      rows.push({ t: now.getTime(), day, name, total, country, x, device, correct, answered });
    }
    return { rows, dup };
  });
  if (!result) return json_({ ok: false, error: 'busy' });
  const board = board_(result.rows);
  const i = board.findIndex(p => p.device === device);
  const days = result.rows.filter(r => r.device === device).length;
  return json_({ ok: true, already: result.dup, rank: i > -1 ? i + 1 : null, days, minDays: minDays_(), top: top_(board) });
}

// ---------------------------------------------------------------- quiz-page boards

function setsSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SETS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(SETS_SHEET);
    sh.appendRow(SET_HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function setRows_(set) {
  return setsSheet_().getDataRange().getValues().slice(1)
    .filter(r => String(r[1]) === set && r[2] !== '')
    .map(r => ({ t: new Date(r[0]).getTime(), name: String(r[2]), correct: Number(r[3]), answered: Number(r[4]), country: String(r[5] || ''), x: String(r[6] || ''), device: String(r[7] || '') }))
    .sort((a, b) => b.correct - a.correct || a.t - b.t);
}

function setTop_(set, rows) {
  const cache = CacheService.getScriptCache();
  if (!rows) {
    const hit = cache.get('set:' + set);
    if (hit) return JSON.parse(hit);
    rows = setRows_(set);
  }
  const top = rows.slice(0, TOP_N).map(r => ({ name: r.name, country: r.country, x: r.x, correct: r.correct, answered: r.answered }));
  cache.put('set:' + set, JSON.stringify(top), TOP_CACHE_SECONDS);
  return top;
}

function saveSet_(d) {
  const set = String(d.set || '');
  const name = cleanName_(d.name);
  const country = cleanCountry_(d.country);
  const x = cleanX_(d.x);
  const correct = Math.round(Number(d.correct));
  const answered = Math.round(Number(d.answered));
  const device = String(d.device || '');
  const valid = SETS.indexOf(set) > -1 && name.length >= 1 && !isVulgar_(name) && country &&
    answered >= 1 && answered <= 50 && correct >= 0 && correct <= answered && DEVICE_RE.test(device);
  if (!valid) return json_({ ok: false, error: 'invalid result' });
  // One result per device per quiz page: the first full attempt counts.
  const result = locked_(() => {
    const rows = setRows_(set);
    let row = rows.find(r => r.device === device);
    const dup = !!row;
    if (!dup) {
      const now = new Date();
      setsSheet_().appendRow([now, set, safe_(name), correct, answered, safe_(country), x, device]);
      row = { t: now.getTime(), name, correct, answered, country, x, device };
      rows.push(row);
      rows.sort((a, b) => b.correct - a.correct || a.t - b.t);
    }
    return { rows, row, dup };
  });
  if (!result) return json_({ ok: false, error: 'busy' });
  return json_({ ok: true, already: result.dup, rank: result.rows.indexOf(result.row) + 1, mine: { correct: result.row.correct, answered: result.row.answered }, top: setTop_(set, result.rows) });
}

// ---------------------------------------------------------------- fan votes

function countsFor_(props, set, id) {
  const raw = props.getProperty('v:' + set + ':' + id);
  return raw ? JSON.parse(raw) : {};
}

function saveVote_(d) {
  const set = String(d.set || ''), id = String(d.incident || ''), opt = String(d.option || ''), device = String(d.device || '');
  if (!SET_RE.test(set) || !ID_RE.test(id) || !OPT_RE.test(opt) || !DEVICE_RE.test(device)) return json_({ ok: false, error: 'invalid vote' });
  const props = PropertiesService.getScriptProperties();
  // The browser remembers its own vote; the cache stops quick repeats from the same device.
  const cache = CacheService.getScriptCache();
  const key = 'd:' + set + ':' + id + ':' + device;
  if (cache.get(key)) return json_({ ok: true, counts: countsFor_(props, set, id) });
  const counts = locked_(() => {
    const c = countsFor_(props, set, id);
    if (Object.keys(c).length >= 8 && !(opt in c)) return c; // incidents have at most 4 options
    c[opt] = (c[opt] || 0) + 1;
    props.setProperty('v:' + set + ':' + id, JSON.stringify(c));
    return c;
  });
  if (!counts) return json_({ ok: false, error: 'busy' });
  cache.put(key, '1', 21600);
  return json_({ ok: true, counts });
}

function getCounts_(set, ids) {
  if (!SET_RE.test(set)) return json_({});
  const props = PropertiesService.getScriptProperties();
  const out = {};
  String(ids || '').split(',').slice(0, 300).forEach(id => { if (ID_RE.test(id)) out[id] = countsFor_(props, set, id); });
  return json_(out);
}

// ---------------------------------------------------------------- web app

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.set) return getCounts_(String(p.set), p.ids);
  const board = String(p.board || 'all');
  if (SETS.indexOf(board) > -1) return json_(setTop_(board));
  return json_(top_());
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  if (d.type === 'player') return savePlayer_(d);
  if (d.type === 'score') return saveScore_(d);
  if (d.type === 'set') return saveSet_(d);
  if (d.type === 'vote') return saveVote_(d);
  return json_({ ok: false, error: 'unknown type' });
}
