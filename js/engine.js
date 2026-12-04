/* VAR Room — game rules, scoring and fan rage.
 * Pure logic, no DOM. Loaded in the browser as a plain script and in Node by
 * scripts/validate-week.js, so keep it dependency-free.
 */
(function (g) {
  'use strict';

  const TIME_LIMIT = 20; // seconds per call
  const SPEED_BONUS = 50; // max bonus for an instant correct call

  const CALLS = [
    { id: 'penalty', label: 'Penalty', hint: 'Foul or handball in the box', key: '1' },
    { id: 'red', label: 'Red card', hint: 'Sending-off offence', key: '2' },
    { id: 'offside', label: 'Offside', hint: 'Offside offence — no goal', key: '3' },
    { id: 'play-on', label: 'Play on', hint: 'No offence — let it stand', key: '4' },
  ];
  const CALL_IDS = CALLS.map((c) => c.id);

  const weeks = [];
  function addWeek(week) {
    weeks.push(week);
    // Newest first: ids are ISO-week style strings like "2026-w49".
    weeks.sort((a, b) => (a.id < b.id ? 1 : -1));
  }

  /** Score a call. points map: callId -> 0..100 (100 = correct, 1..99 = partial). */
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
    CALLS,
    CALL_IDS,
    weeks,
    addWeek,
    scoreCall,
    rageFor,
    quip,
    rageLevel,
    rank,
  };
  g.VARRoom = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
