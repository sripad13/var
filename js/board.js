// Daily leaderboard. Shares the Supabase project with the fan-agreement counts.
// A random device id identifies the browser; there are no accounts.
(function () {
  const cfg = window.VAR_CONFIG || {};
  const enabled = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);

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

  function nickname() {
    try {
      return localStorage.getItem('varroom:nick') || '';
    } catch (e) {
      return '';
    }
  }

  // Returns the player's rank on this puzzle's board.
  function submit(puzzleId, nick, total) {
    try {
      localStorage.setItem('varroom:nick', nick);
    } catch (e) { /* not saved, still posted */ }
    return rpc('submit_score', { p_puzzle: puzzleId, p_device: deviceId(), p_nick: nick, p_total: total });
  }

  function top(puzzleId) {
    return rpc('leaderboard', { p_puzzle: puzzleId, p_limit: 10 });
  }

  window.VARBoard = { enabled, submit, top, nickname };
})();
