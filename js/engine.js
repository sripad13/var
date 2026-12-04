/* VAR Room — game rules, scoring and fan rage.
 * Pure logic, no DOM. Loaded in the browser as a plain script and in Node by
 * scripts/validate-week.js, so keep it dependency-free.
 */
(function (g) {
  'use strict';

  const TIME_LIMIT = 30; // seconds per question
  const SPEED_BONUS = 50; // max bonus for an instant correct call

  // Each incident brings its own question and 2–4 answers. `icon` only picks
  // the little symbol drawn on the button.
  const ICONS = ['goal', 'no-goal', 'penalty', 'red', 'yellow', 'offside', 'play-on'];

  // One puzzle per local calendar day. Ids are YYYY-MM-DD and sort newest first.
  const puzzles = [];
  function addPuzzle(p) {
    puzzles.push(p);
    puzzles.sort((a, b) => (a.id < b.id ? 1 : -1));
  }
  function fmtDate(d) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  // Deterministic shuffle so the answer order is the same for everyone, and the
  // correct answer is not always the first button.
  function shuffle(arr, seed) {
    let h = 2166136261;
    for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      const j = h % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function todayId() {
    return fmtDate(new Date());
  }

  /** Score a call. points map: option id -> 0..100 (100 = correct, 1..99 = partial). */
  function scoreCall(incident, callId, timeLeft) {
    const base = callId ? incident.points[callId] || 0 : 0;
    const t = Math.max(0, Math.min(TIME_LIMIT, timeLeft || 0));
    const bonus = base > 0 ? Math.round(SPEED_BONUS * (base / 100) * (t / TIME_LIMIT)) : 0;
    return {
      base,
      bonus,
      total: base + bonus,
      correct: base === 100,
      partial: base > 0 && base < 100,
      timedOut: !callId,
    };
  }

  /** Rage delta for each fanbase after a call. No call = both sides fume. */
  function rageFor(incident, callId) {
    if (!callId) return { home: 15, away: 15 };
    const r = (incident.rage && incident.rage[callId]) || {};
    return { home: r.home || 0, away: r.away || 0 };
  }

  const QUIPS = {
    relief: [
      'Justice. Finally.',
      'Correct call. We take those.',
      'See? The system works (this once).',
    ],
    low: [
      'Not happy, but we move on.',
      'Questionable. Very questionable.',
      'I will be thinking about this at 3am.',
    ],
    mid: [
      'Same old story. Every. Single. Week.',
      'Someone check the VAR room for bias.',
      'This is why I cancelled my subscription.',
      'Show us the lines! SHOW US THE LINES!',
    ],
    high: [
      'DISGRACE. Absolute disgrace.',
      'Scrap VAR. Scrap football. Scrap everything.',
      'Petition to replay the match has 40,000 signatures.',
      'Phone-in lines are melting.',
      'Season ticket? Shredded. Live on camera.',
    ],
  };
  function quip(delta, rnd) {
    const r = typeof rnd === 'number' ? rnd : Math.random();
    const pool = delta < 0 ? QUIPS.relief : delta <= 20 ? QUIPS.low : delta <= 40 ? QUIPS.mid : QUIPS.high;
    return pool[Math.floor(r * pool.length) % pool.length];
  }

  function rageLevel(v) {
    if (v >= 70) return { emoji: '🔥', label: 'Meltdown' };
    if (v >= 45) return { emoji: '🤬', label: 'Furious' };
    if (v >= 20) return { emoji: '😠', label: 'Fuming' };
    return { emoji: '😐', label: 'Calm-ish' };
  }

  const RANKS = [
    [600, 'Elite Panel'],
    [450, 'Select Group'],
    [300, 'National List'],
    [150, 'County FA'],
    [0, 'Sunday League'],
  ];
  function rank(total) {
    return RANKS.find(([min]) => total >= min)[1];
  }
  const MAX_PER_INCIDENT = 100 + SPEED_BONUS;

  const api = {
    TIME_LIMIT,
    SPEED_BONUS,
    MAX_PER_INCIDENT,
    ICONS,
    puzzles,
    addPuzzle,
    fmtDate,
    todayId,
    shuffle,
    scoreCall,
    rageFor,
    quip,
    rageLevel,
    rank,
  };
  g.VARRoom = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
