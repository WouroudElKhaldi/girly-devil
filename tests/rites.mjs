// Screenshots of the two rites at fixed poses. Usage: node tests/rites.mjs outDir
import { chromium } from 'playwright-core';
const BASE = 'http://localhost:5174/', out = process.argv[2];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', e => errs.push(e.message));
const shot = async (name, fn, arg) => { if (fn) await page.evaluate(fn, arg); await page.waitForTimeout(250); await page.screenshot({ path: `${out}/${name}.png` }); };
await page.goto(BASE + '?play=procession:2'); await page.waitForTimeout(2500);
await shot('proc_start');
await page.evaluate(() => { const M = window.__rite._M; M.phaseT = 0; });
await page.keyboard.down('KeyW'); await page.waitForTimeout(1200); await page.keyboard.up('KeyW');
await shot('proc_walk');
await page.evaluate(() => { const M = window.__rite._M; M.phase = 'walk'; M.phaseT = 0.01; M.react = 99; });
await page.waitForTimeout(400);
await page.evaluate(() => { const M = window.__rite._M; M.react = 99; M.turner = { m: M.line.find(m => m.k === 1), t: 1.0, k: 1 }; M.gaze = -99; });
await shot('proc_turn');
await page.evaluate(() => { const M = window.__rite._M; M.turner = null; M.pitch = 0.25; M.pz = -(M.L - 2); M.s = M.L - 2; M.react = 99; });
await shot('proc_altar', () => { const M = window.__rite._M; M.pz = M.altarZ + 9; M.s = M.L; for (const m of M.line) m.group.visible = false; });
console.log(await page.evaluate(() => { const M = window.__rite._M; return JSON.stringify({ dead: M.dead, s: M.s, phase: M.phase }); }));

await page.goto(BASE + '?play=bellfry:3'); await page.waitForTimeout(2000);
await shot('bell_start');
await shot('bell_down', () => { const M = window.__rite._M; M.pitch = -0.5; });
await shot('bell_up', () => { const M = window.__rite._M; M.pitch = 0.9; });
await page.evaluate(() => { const M = window.__rite._M; const p = M.pends[0]; const a = p.a - 0.35, r = 2.25; M.th = a; M.px = Math.cos(a) * r; M.pz = Math.sin(a) * r; M.py = Math.floor(a / (Math.PI * 2 / 18)) * 0.21; M.yaw = Math.PI - a; M.pitch = 0.1; M.tollT = 99; p.w = 0; });
await shot('bell_pend', () => { window.__rite._M.pends.forEach(p => { p.ph = 0.9; }); });
console.log(await page.evaluate(() => { const M = window.__rite._M; return JSON.stringify({ dead: M.dead && M.dead.cause, N: M.N, gaps: [...M.gaps], pends: M.pends.map(p => p.k), gargs: M.gargs.map(g => g.k), cut: M.cut }); }));
console.log(errs.join(' | ') || 'No JS errors.');
await b.close();
