// Records a run of level 1, then replays it as a ghost. Usage: node tests/ghost.mjs outDir
import { chromium } from 'playwright-core';
const BASE = 'http://localhost:5174/', out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome', headless: true });
const page = await b.newPage({ viewport: { width: 1280, height: 760 } });
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.goto(BASE); await page.evaluate(() => { localStorage.clear(); }); await page.reload();
await page.click('[data-act="guest"]');
await page.goto(BASE + '?play=story:0'); await page.waitForTimeout(600);
await page.evaluate(() => { const G = window.__game, w = G.hooks.win; G.hooks.win = r => { window.__path = r.path; w(r); }; });
await page.keyboard.down('ArrowRight');
for (let i = 0; i < 40 && !(await page.evaluate(() => window.__path !== undefined)); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(400); }
await page.keyboard.up('ArrowRight');
const n = await page.evaluate(() => window.__path && window.__path.length);
console.log('recorded values:', n);
await page.waitForTimeout(800); await page.screenshot({ path: out + '/complete.png' });
await page.goto(BASE + '?play=story:0'); await page.waitForTimeout(400);
await page.evaluate(() => { const L = window.__game._L, p = []; for (let i = 0; i < 300; i++) p.push(Math.round(L.p.x + i * 6), Math.round(L.p.y), 1, 0, 10); window.__game.setGhost({ name: 'Morwen', p }); });
await page.waitForTimeout(1600); await page.screenshot({ path: out + '/ghost.png' });
console.log(errs.length ? errs.join(' | ') : 'No JS errors.');
await b.close();
