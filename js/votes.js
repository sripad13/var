// Fan agreement: after a player makes a call, show what share of fans picked the same.
// Counts come from Supabase (see docs/supabase.sql). Hidden when not configured or on error.
(function () {
  const cfg = window.VAR_CONFIG || {};
  const enabled = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  const MIN_VOTES = 10; // below this, show a count instead of a percentage

  function rpc(name, body) {
    return fetch(`${cfg.supabaseUrl}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }).then((r) => {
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

  const memoKey = (incidentId) => `varroom:vote:${incidentId}`;

  // One vote per incident per device. The server enforces this too (vote_log primary key).
  function alreadyVoted(incidentId) {
    try {
      return !!localStorage.getItem(memoKey(incidentId));
    } catch (e) {
      return false;
    }
  }
  function remember(incidentId, optionId) {
    try {
      localStorage.setItem(memoKey(incidentId), optionId);
    } catch (e) { /* storage may be blocked; the server still counts */ }
  }

  // Records the call (once per browser) and returns the current counts: [{ option_id, votes }]
  function submit(puzzleId, incidentId, optionId) {
    if (!enabled) return Promise.resolve(null);
    if (alreadyVoted(incidentId)) {
      return rpc('incident_counts', { p_puzzle: puzzleId, p_incident: incidentId });
    }
    remember(incidentId, optionId);
    return rpc('cast_vote', { p_puzzle: puzzleId, p_incident: incidentId, p_option: optionId, p_device: deviceId() });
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

  window.VARVotes = { enabled, submit, render, rpc, deviceId };
})();
