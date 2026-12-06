// Fan split: after a call, show what share of fans picked each answer.
// Counts come from the Apps Script backend (leaderboard/Code.gs). Hidden when not configured or on error.
(function () {
  const cfg = window.VAR_CONFIG || {};
  const url = cfg.lbUrl || '';
  const enabled = !!url;
  const MIN_VOTES = 10; // below this, the daily game shows a count instead of a percentage

  // GET with query params, or POST a JSON body as text/plain (no CORS preflight for Apps Script).
  function api(params, body) {
    const req = body
      ? fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      : fetch(url + '?' + new URLSearchParams(params));
    return req.then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });
  }

  // A random id per browser, shared with the leaderboard. No accounts.
  function deviceId() {
    let id = null;
    try {
      id = localStorage.getItem('varroom:device');
    } catch (e) { /* storage blocked */ }
    if (!id) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      try {
        localStorage.setItem('varroom:device', id);
      } catch (e) { /* the id only lasts this visit */ }
    }
    return id;
  }

  const memoKey = (set, incidentId) => `varroom:vote:${set}:${incidentId}`;
  function alreadyVoted(set, incidentId) {
    try {
      return !!localStorage.getItem(memoKey(set, incidentId));
    } catch (e) {
      return false;
    }
  }
  function remember(set, incidentId, optionId) {
    try {
      localStorage.setItem(memoKey(set, incidentId), optionId);
    } catch (e) { /* storage may be blocked; the server still counts once per device for a while */ }
  }

  const toRows = (counts) => Object.keys(counts || {}).map((k) => ({ option_id: k, votes: counts[k] }));

  // Records the call (once per browser) and returns the current counts: [{ option_id, votes }]
  function submit(set, incidentId, optionId) {
    if (!enabled) return Promise.resolve(null);
    if (alreadyVoted(set, incidentId)) {
      return api({ set, ids: incidentId }).then((d) => toRows(d[incidentId]));
    }
    return api(null, { type: 'vote', set, incident: incidentId, option: optionId, device: deviceId() }).then((d) => {
      if (!d.ok) throw new Error(d.error || 'rejected');
      remember(set, incidentId, optionId);
      return toRows(d.counts);
    });
  }

  // Builds the "XX% of fans agree with you" line and a bar per option.
  function render(options, callId, rows) {
    if (!rows || !rows.length) return '';
    const total = rows.reduce((n, r) => n + r.votes, 0);
    const mine = (rows.find((r) => r.option_id === callId) || { votes: 0 }).votes;
    const label = (id) => (options.find((o) => o.id === id) || { label: id }).label;
    if (total < MIN_VOTES) {
      return `<p class="fans-line">${total} ${total === 1 ? 'fan has' : 'fans have'} made a call so far. Percentages appear after ${MIN_VOTES}.</p>`;
    }
    const pct = Math.round((mine / total) * 100);
    const bars = options
      .map((o) => {
        const v = (rows.find((r) => r.option_id === o.id) || { votes: 0 }).votes;
        const p = Math.round((v / total) * 100);
        return `<div class="fan-bar${o.id === callId ? ' mine' : ''}"><span>${label(o.id)}</span><i style="--p:${p}%"></i><b>${p}%</b></div>`;
      })
      .join('');
    return `<p class="fans-line"><b>${pct}% of fans</b> agree with you.</p><div class="fan-bars">${bars}</div>`;
  }

  window.VARVotes = { enabled, submit, render, api, deviceId };
})();
