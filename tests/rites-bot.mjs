// Bot playthroughs: walks the procession by its rules, climbs the bellfry steering along the stair.
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 960, height: 540 } });
page.on('pageerror', e => console.log('ERR', e.message));
let won = null;
await page.exposeFunction('__won', r => { won = r; });
for (const lv of []) {
  won = null;
  await page.goto('http://localhost:5174/?play=' + lv); await page.waitForTimeout(800);
  await page.evaluate(() => { const R = window.__rite, w = R.hooks.win; window.__causes = []; const dd = R.hooks.death; R.hooks.death = (n, c, i) => { window.__causes.push(c + '@' + (R._M.kind === 'bellfry' ? Math.floor(R._M.th / (Math.PI / 9)) : R._M.s.toFixed(0))); dd(n, c, i); }; R.hooks.win = r => { window.__won(r.time); w(r); };
    // bot: walks only in walk phases, keeps to its slot, looks down when one turns
    setInterval(() => { const M = R._M; if (!M || M.dead) return; const d = -M.s - M.pz; const go = M.phase === 'walk' && d < 0.4 || d < -0.9; window.__k = go; M.pitch = M.turner ? -1.2 : 0; }, 16); });
  for (const t0 = Date.now(); Date.now() - t0 < 140000 && won === null;) { const go = await page.evaluate(() => window.__k); if (go) await page.keyboard.down('KeyW'); else await page.keyboard.up('KeyW'); await page.waitForTimeout(60); }
  await page.keyboard.up('KeyW');
  console.log(lv, await page.evaluate(() => JSON.stringify({ deaths: window.__rite.run.deaths, s: +window.__rite._M.s.toFixed(1), L: window.__rite._M.L })), 'won:', won, await page.evaluate(() => window.__causes.join(',')));
}
for (const lv of ['bellfry:0', 'bellfry:2', 'bellfry:4']) {
  won = null;
  await page.goto('http://localhost:5174/?play=' + lv); await page.waitForTimeout(800);
  await page.evaluate(() => { const R = window.__rite, w = R.hooks.win; window.__causes = []; const dd = R.hooks.death; R.hooks.death = (n, c, i) => { window.__causes.push(c + '@' + (R._M.kind === 'bellfry' ? Math.floor(R._M.th / (Math.PI / 9)) : R._M.s.toFixed(0))); dd(n, c, i); }; R.hooks.win = r => { window.__won(r.time); w(r); };
    setInterval(() => { const M = R._M; if (!M || M.dead) return; const e = M.exit.group.position; M.yaw = Math.floor(M.th / (Math.PI / 9)) > M.N + 4 ? Math.atan2(-(e.x - M.px), -(e.z - M.pz)) : Math.PI - M.th - 0.35; for (const p of M.pends) { p.w = 0; p.ph = Math.PI / 2; } }, 16); });
  await page.keyboard.down('KeyW');
  for (const t0 = Date.now(); Date.now() - t0 < 90000 && won === null;) {
    // jump at gaps
    const j = await page.evaluate(() => { const M = window.__rite._M; const k = Math.floor(M.th / (Math.PI / 9)); const f = M.th / (Math.PI / 9) - k; return M.ground && f > 0.45 && M.gaps.has(k + 1); });
    if (j) await page.keyboard.press('Space');
    await page.waitForTimeout(50);
  }
  await page.keyboard.up('KeyW');
  console.log(lv, await page.evaluate(() => { const M = window.__rite._M; return JSON.stringify({ deaths: window.__rite.run.deaths, step: Math.floor(M.th / (Math.PI / 9)), N: M.N, cut: M.cut }); }), 'won:', won, await page.evaluate(() => window.__causes.join(',')));
}
await b.close();
