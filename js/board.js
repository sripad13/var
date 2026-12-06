// Daily leaderboard. Shares the Supabase project and request helper with js/votes.js (load that first).
// A random device id identifies the browser; there are no accounts.
(function () {
  const cfg = window.VAR_CONFIG || {};
  const enabled = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);

  const { rpc, deviceId } = window.VARVotes; // shared with the fan counts (js/votes.js)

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
