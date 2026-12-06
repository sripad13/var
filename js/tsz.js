// The Sportzine network header: burger, Football dropdown and the logo's site switcher.
(function () {
  const b = document.getElementById('tszBurger'), n = document.getElementById('tszNav'), c = document.getElementById('tszCar');
  if (b) b.onclick = () => b.setAttribute('aria-expanded', n.classList.toggle('open'));
  if (c) c.onclick = () => c.setAttribute('aria-expanded', c.parentElement.classList.toggle('open'));
  // More Games popup
  const G = document.getElementById('tszGames'), GP = document.getElementById('tszGamesPop');
  if (G && GP) {
    const show = (o) => { GP.hidden = !o; if (o) GP.querySelector('.tsz-gclose').focus(); else G.focus(); };
    G.onclick = () => { show(true); if (typeof gtag === 'function') gtag('event', 'more_games_open'); };
    GP.querySelector('.tsz-gclose').onclick = () => show(false);
    GP.onclick = (e) => { if (e.target === GP) show(false); };
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !GP.hidden) show(false); });
  }
  const L = document.getElementById('tszLogo'), P = document.getElementById('tszPop');
  if (!L || !P) return;
  const set = (o) => { P.hidden = !o; L.setAttribute('aria-expanded', o); };
  L.addEventListener('click', (e) => { e.preventDefault(); set(P.hidden); if (!P.hidden) P.querySelector('a').focus(); });
  document.addEventListener('click', (e) => { if (!P.hidden && !P.contains(e.target) && !L.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !P.hidden) { set(false); L.focus(); } });
  const cur = P.querySelector('a.cur');
  if (cur) cur.addEventListener('click', (e) => { e.preventDefault(); set(false); location.href = cur.href; });
})();
