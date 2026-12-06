// Copies partials/tsz-header.html into the hand-written pages, between the
// <!-- tsz:start --> and <!-- tsz:end --> markers. With --check it only reports
// pages that are out of date (used on deploy). Quiz pages read the partial directly.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const PAGES = ['index.html', 'log.html', 'chelsea-liverpool-pl2627.html'];
const header = fs.readFileSync(path.join(root, 'partials/tsz-header.html'), 'utf8').trim();
const block = `<!-- tsz:start -->\n${header}\n<!-- tsz:end -->`;
const check = process.argv.includes('--check');
let stale = 0;
for (const p of PAGES) {
  const file = path.join(root, p);
  const s = fs.readFileSync(file, 'utf8');
  const next = s.replace(/<!-- tsz:start -->[\s\S]*?<!-- tsz:end -->/, block);
  if (!s.includes('<!-- tsz:start -->')) { console.error(`${p}: no tsz markers`); stale++; continue; }
  if (next !== s) { stale++; if (check) console.error(`${p}: header out of date, run node scripts/sync-header.js`); else fs.writeFileSync(file, next); }
}
if (check && stale) process.exit(1);
if (!check) console.log(`header synced (${stale} page${stale === 1 ? '' : 's'} changed)`);
