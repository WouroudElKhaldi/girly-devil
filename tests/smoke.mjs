// Browser smoke test: plays a sample of levels with fake input and reports JS errors.
// Usage: npm run dev (in another terminal), then: node tests/smoke.mjs [outDir]
import { chromium } from 'playwright-core';

const BASE = process.env.BASE || 'http://localhost:5174/';
const out = process.argv[2];
const levels = ['story:0', 'story:4', 'story:12', 'story:23', 'story:36', 'story:44', 'story:47', 'story:55', 'story:66', 'story:73', 'story:80', 'story:95', 'wayup:0', 'wayup:4', 'wayup:9', 'descent:0', 'descent:5', 'descent:9', 'daily:0', 'gauntlet:0', 'gauntlet:7', 'maze:0', 'maze:9', 'procession:0', 'procession:4', 'bellfry:0', 'bellfry:4', 'secret:0'];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
const errors = [];
page.on('pageerror', e => errors.push(`[pageerror] ${e.message}`));
// a 404 from the leaderboard is expected until `npm run setup:supabase` has created the runs table
let missing404 = 0;
page.on('console', m => { if (m.type() !== 'error' || /fonts\.g/.test(m.text())) return; if (/status of 404/.test(m.text())) { missing404++; return; } errors.push(`[console] ${m.text()}`); });

// menu flow
await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'domcontentloaded' });
await page.click('[data-act="guest"]');
await page.click('[data-act="worlds"]');
await page.click('[data-act="world"][data-v="0"]');
await page.click('[data-act="play"][data-v="0"]');
await page.waitForTimeout(800);
console.log('menu flow ok:', await page.textContent('#hud-level'));

for (const lv of levels) {
  const before = errors.length;
  await page.goto(`${BASE}?play=${lv}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  if (/^(maze|procession|bellfry)/.test(lv)) { await page.waitForTimeout(1500); await page.keyboard.down('KeyW'); await page.waitForTimeout(1500); await page.keyboard.up('KeyW'); }
  await page.keyboard.down('ArrowRight');
  for (let i = 0; i < 12; i++) { await page.keyboard.down('Space'); await page.waitForTimeout(lv.startsWith('wayup') ? 260 : 120); await page.keyboard.up('Space'); await page.waitForTimeout(180); }
  await page.keyboard.up('ArrowRight');
  const hud = await page.evaluate(() => [...document.querySelectorAll('#hud .pill')].map(e => e.textContent).join(' | '));
  const done = await page.$('.panel .rating');
  console.log(`${lv.padEnd(9)} ${errors.length > before ? 'ERRORS' : 'ok    '} ${hud}${done ? '  [completed]' : ''}`);
  if (out) await page.screenshot({ path: `${out}/${lv.replace(':', '_')}.png` });
}
await browser.close();
if (errors.length) { console.log('\n' + [...new Set(errors)].join('\n')); process.exit(1); }
console.log('\nNo JS errors.' + (missing404 ? ` (${missing404} expected 404s from the leaderboard table, not created yet)` : ''));
