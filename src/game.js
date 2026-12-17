// Core engine: physics, traps, events, rendering
import { Sound } from './audio.js';
import { Avatar } from './avatar.js';
import { Themes } from './themes.js';
import { getLevel } from './levels.js';

export const TS = 32;
// How much of the level is in view. A phone held sideways sees a little less of it, so everything on it is bigger.
export let VH = 544, VW = 960;
export function setViewWidth(w) { VW = w; }
export function setViewHeight(h) { VH = h; }
const P = { run: 230, accG: 2800, accA: 1900, jump: 640, gUp: 2000, gCut: 4400, gDown: 2300, maxFall: 860, spring: 1000, coyote: 0.1, buffer: 0.13 };
export const DIFFS = {
  easy: { id: 'easy', rank: 0, name: 'Easy', emoji: '', speed: 0.8, popDelay: 0.35, fallDelay: 0.55, warn: 0.5, checkpoints: true },
  medium: { id: 'medium', rank: 1, name: 'Medium', emoji: '', speed: 1, popDelay: 0.12, fallDelay: 0.35, warn: 0.3, checkpoints: true },
  hard: { id: 'hard', rank: 2, name: 'Hard', emoji: '', speed: 1.25, popDelay: 0, fallDelay: 0.2, warn: 0.16, checkpoints: false },
};
const RANK = { easy: 0, medium: 1, hard: 2 };
const SOLID = new Set(['#', 'f', 'i', 'S', 'a', 'b']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const hash = (x, y) => { const s = Math.sin(x * 91.7 + y * 47.3) * 43758.5453; return s - Math.floor(s); };

export const Game = (() => {
  let L = null, run = null, active = false, paused = false;
  let cache = null, cacheDirty = true, cacheK = 0, hudAcc = 0;
  const input = { left: false, right: false, jump: false, jumpBuf: 0 };
  const hooks = { hud() {}, say() {}, death() {}, win() {}, dev() {}, fake() {}, secret() {} };
  let avatar = Avatar.preset('girl');
  // aura: a soft light behind the player, so she stays easy to find on a small screen
  const settings = { shake: true, aura: false };
  let ghost = null; // best run from the leaderboard: { name, p: [x,y,face,air,run*10, ...] } at 15 fps

  // ---------- lifecycle ----------
  function start(mode, index, diffId) {
    const def = getLevel(mode, index);
    run = { mode, index, def, diff: DIFFS[diffId] || DIFFS.easy, deaths: 0, time: 0, hearts: new Set(), checkpoint: null, total: (def.map.join('').match(/h/g) || []).length, done: false };
    build(); active = true; paused = false;
    hooks.hud(hud());
  }
  function stop() { active = false; L = null; run = null; }
  function restart() { if (!run) return; run.lastPath = null; run.memory = {}; run.checkpoint = null; run.hearts = new Set(); run.time = 0; run.deaths = 0; run.done = false; build(); hooks.hud(hud()); }

  function build() {
    const def = run.def, d = run.diff;
    const rows = def.map.slice();
    while (rows.length < 17) rows.unshift('');
    const Wl = Math.max(30, ...rows.map(r => r.length)), H = rows.length, W = Math.max(Wl, Math.ceil(VW / TS) + 1);
    const grid = rows.map(r => { const b = r.padEnd(Wl, '.').slice(0, Wl), last = b[Wl - 1]; return (b + (last === '#' ? '#' : '.').repeat(W - Wl)).split(''); });
    L = { W, H, grid, ents: [], parts: [], t: 0, gdir: 1, reverse: 0, dark: false, darkA: 0, shake: 0, camX: 0, camY: 0,
      revealed: new Set(), shakes: new Map(), pops: new Map(), springs: new Map(), flipCd: 0, door: null, lava: null, ceil: null, desc: !!def.descent, hitstop: 0, flash: null, irisT: 0, zoom: 1, judas: 0, bleed: new Map(), reform: [], grudge: null,
      won: false, winT: 0, deadT: 0, cps: new Set(), labels: def.labels || {}, signs: def.signs || [] };
    L.fromStart = !run.checkpoint;
    if (ghost && L.fromStart) L.ents.push(makeGhost(ghost));
    let spawn = { x: 2, y: H - 4 };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = grid[y][x];
      if (c === 'P') { spawn = { x, y }; grid[y][x] = '.'; }
      else if (c === '!') grid[y][x] = d.rank >= 2 ? '^' : '.';
      else if (c === '?') grid[y][x] = d.rank >= 1 ? '^' : '.';
      else if (c === '&') grid[y][x] = d.rank === 0 ? '#' : '.';
      else if (c === 'C' && !d.checkpoints) grid[y][x] = '.';
      else if (c === 'h' && run.hearts.has(x +',' + y)) grid[y][x] = '.';
      else if (c === 'D' || c === 'd') { const e = makeDoor(x, y, c === 'd'); L.ents.push(e); if (c === 'D') L.door = e; grid[y][x] = '.'; }
      else if (c === 'o') { L.ents.push(makeSaw(x * TS + 16, y * TS + 16, 0, 0)); grid[y][x] = '.'; }
      else if (c === 'O') { L.ents.push(makeEye(x * TS + 16, y * TS + 16)); grid[y][x] = '.'; }
      else if (c === 'M') { L.ents.unshift(makeMirror(x, y, 7, 5, false)); grid[y][x] = '.'; }
      else if (c === 'N') { L.ents.unshift(makeMirror(x, y, 2, 3, true)); grid[y][x] = '.'; }
      else if (c === 'Y') { L.ents.push(makePress(x, y)); grid[y][x] = '.'; }
      else if (c === 'm' || c === 'n') { L.ents.push(makePlat(x, y, c === 'm' ? 1 : -1)); grid[y][x] = '.'; }
    }
    L.events = (def.events || []).filter(e => e.only ? e.only === d.id : RANK[e.diff || 'easy'] <= d.rank).map(e => ({ ...e, fired: false, wait: -1 }));
    initDirector();
    const sp = run.checkpoint || spawn;
    L.p = { x: sp.x * TS + (TS - 18) / 2, y: (sp.y + 1) * TS - 28, w: 18, h: 28, vx: 0, vy: 0, onGround: false, coyote: 0, face: 1, dead: false, sx: 1, sy: 1, blinkT: 2, groundTiles: [] };
    if (run.checkpoint) L.cps.add(run.checkpoint.key);
    if (run.irisIn) { L.irisT = 0.38; run.irisIn = false; }
    cam(true);
    cacheDirty = true;
  }

  // ---------- update ----------
  function update(dt) {
    if (!active || paused || !L || run.done) return;
    dt = Math.min(dt, 1 / 30);
    if (L.flash) { L.flash.t -= dt; if (L.flash.t <= 0) L.flash = null; }
    if (L.hitstop > 0) { L.hitstop -= dt; return; } // freeze a beat so the betrayal registers
    if (L.irisT > 0) L.irisT -= dt;
    if (L.judas > 0) L.judas -= dt;
    L.zoom += ((L.dir && L.dir.idle > 1.5 && !L.p.dead ? 1.06 : 1) - L.zoom) * Math.min(1, dt * (L.zoom > 1.001 ? 1.2 : 4));
    L.t += dt; if (!L.won) run.time += dt;
    const p = L.p;
    L.flipCd -= dt; if (L.reverse > 0) L.reverse -= dt;
    L.darkA += ((L.dark ? 1 : 0) - L.darkA) * Math.min(1, dt * 4);
    L.shake = Math.max(0, L.shake - dt * 30);
    input.jumpBuf -= dt;
    const plat = p.onGround && L.ents.find(e => e.type === 'plat' && Math.abs(p.y + p.h - e.y) < 3 && p.x + p.w > e.x && p.x < e.x + e.w);
    for (const e of L.ents) e.update && e.update(dt);
    if (plat && !p.dead) p.x += plat.dx;
    if (p.dead) { L.deadT -= dt; if (L.deadT <= 0) build(); }
    else if (L.won) { L.winT -= dt; p.sx = p.sy = Math.max(0.01, L.winT / 0.7); if (L.winT <= 0) finish(); }
    else { physics(dt); if (!p.dead) interact(); if (!p.dead) events(dt); if (!p.dead && !L.won) director(dt); }
    runSched(dt);
    L.ents = L.ents.filter(e => !e.gone);
    for (const [k, t] of L.pops) { const n = t - dt; if (n <= 0) { L.pops.delete(k); const [x, y] = k.split(',').map(Number); if (L.grid[y][x] === 'w') popSpike(x, y, '^'); } else L.pops.set(k, n); }
    for (const [k, t] of L.shakes) { const n = t - dt; if (n <= 0) { L.shakes.delete(k); const [x, y] = k.split(',').map(Number); if (L.grid[y][x] === 'f') { L.grid[y][x] = '.'; L.ents.push(makeFall(x, y, 0)); cacheDirty = true; Sound.sfx('crumble'); } } else L.shakes.set(k, n); }
    for (const [k, t] of L.springs) { if (t - dt <= 0) L.springs.delete(k); else L.springs.set(k, t - dt); }
    // bleeding blocks dissolve, then grow back crowned with spikes
    for (const [k, t] of L.bleed) {
      const n = t - dt; if (n > 0) { L.bleed.set(k, n); continue; }
      L.bleed.delete(k); const [x, y] = k.split(',').map(Number);
      if (L.grid[y][x] === 'b') { L.grid[y][x] = '.'; cacheDirty = true; burst(x * TS + 16, y * TS + 16, 10, 'dot', ['#5a0610', '#2a0206']); Sound.sfx('crumble'); L.reform.push({ x, y, t: 1.2 }); }
    }
    for (const r of L.reform) {
      r.t -= dt; if (r.t > 0) continue;
      if (overlaps(p, { x: r.x * TS, y: r.y * TS, w: TS, h: TS })) { r.t = 0.15; continue; }
      r.done = true; L.grid[r.y][r.x] = '#'; if (L.grid[r.y - 1] && L.grid[r.y - 1][r.x] === '.') L.grid[r.y - 1][r.x] = '^';
      cacheDirty = true; Sound.sfx('shing');
    }
    L.reform = L.reform.filter(r => !r.done);
    if (L.lava) { L.lava.y -= L.lava.speed * dt; if (!p.dead && p.y + p.h > L.lava.y + 8) die('lava'); }
    if (L.ceil) {
      // the ceiling hangs just above the screen: it catches up when you are far ahead, then creeps at its own pace
      const gap = p.y - L.ceil.y, boost = gap > VH * 0.5 ? 2 : 1;
      L.ceil.y += L.ceil.speed * boost * dt;
      if (!p.dead && !L.won && p.y < L.ceil.y + 4) die('crush');
    }
    for (const q of L.parts) { q.life -= dt; q.vy += (q.g || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot = (q.rot || 0) + dt * 4; }
    L.parts = L.parts.filter(q => q.life > 0);
    if (!p.dead) cam(false, dt);
    hudAcc += dt; if (hudAcc > 0.1) { hudAcc = 0; hooks.hud(hud()); }
  }

  function physics(dt) {
    const p = L.p, g = L.gdir;
    let dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (L.reverse > 0) dir = -dir;
    const target = dir * P.run, acc = p.onGround ? P.accG : P.accA;
    p.vx = p.vx < target ? Math.min(target, p.vx + acc * dt) : Math.max(target, p.vx - acc * dt);
    if (dir) p.face = dir;
    p.coyote = p.onGround ? P.coyote : p.coyote - dt;
    if (input.jumpBuf > 0 && p.coyote > 0) {
      p.vy = -P.jump * (L.judas > 0 ? 1.7 : 1) * g; p.coyote = 0; input.jumpBuf = 0; p.onGround = false; p.sx = 0.8; p.sy = 1.22;
      Sound.sfx('jump'); dust(p, 4); maybeSnipe(p);
    }
    const rising = p.vy * g < 0;
    p.vy += (rising ? (input.jump ? P.gUp : P.gCut) : P.gDown) * g * dt;
    if (p.vy * g > P.maxFall) p.vy = P.maxFall * g;
    const was = p.onGround;
    moveX(p, p.vx * dt);
    moveY(p, p.vy * dt);
    if (p.onGround && !was) { p.sx = 1.25; p.sy = 0.78; Sound.sfx('land'); dust(p, 5); }
    p.sx += (1 - p.sx) * Math.min(1, dt * 12); p.sy += (1 - p.sy) * Math.min(1, dt * 12);
    if (p.x < 0) { p.x = 0; p.vx = 0; }
    if (p.x + p.w > L.W * TS) { p.x = L.W * TS - p.w; p.vx = 0; }
    if (p.y > L.H * TS + 40 || p.y + p.h < -90) die('fall');
  }
  // ink bridges are written and erased by a slow wave travelling forward
  const inkV = x => Math.sin(L.t * (run.diff.rank === 0 ? 1.9 : 2.5) - x * 0.55);
  const inkOn = x => inkV(x) > (run.diff.rank === 0 ? -0.45 : -0.2);
  const tile = (x, y) => (y < 0 || y >= L.H) ? '.' : (x < 0 || x >= L.W) ? '#' : L.grid[y][x];
  function solids(p, prevFoot) {
    const out = [];
    const x0 = Math.floor(p.x / TS) - 1, x1 = Math.floor((p.x + p.w) / TS) + 1, y0 = Math.floor(p.y / TS) - 1, y1 = Math.floor((p.y + p.h) / TS) + 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = tile(x, y);
      if (SOLID.has(c) || (c === 'U' && inkOn(x))) out.push({ x: x * TS, y: y * TS, w: TS, h: TS, c, tx: x, ty: y });
      else if (c === '-' && prevFoot !== undefined && L.gdir > 0 && prevFoot <= y * TS + 0.5) out.push({ x: x * TS, y: y * TS, w: TS, h: 10, c, tx: x, ty: y });
    }
    for (const e of L.ents) if (e.solid) out.push(e);
    return out;
  }
  function reveal(r) { const k = r.tx +',' + r.ty; if (!L.revealed.has(k)) { L.revealed.add(k); cacheDirty = true; burst(r.x + 16, r.y + 16, 8, 'star'); } }
  function moveX(p, dx) {
    p.x += dx;
    for (const r of solids(p)) if (overlaps(p, r)) {
      if (r.c === 'i') reveal(r);
      if (dx > 0) p.x = r.x - p.w; else if (dx < 0) p.x = r.x + r.w;
      p.vx = 0;
    }
  }
  function moveY(p, dy) {
    const prevFoot = p.y + p.h;
    p.y += dy; p.onGround = false; p.groundTiles = [];
    for (const r of solids(p, prevFoot)) if (overlaps(p, r)) {
      if (r.c === '-' && dy <= 0) continue;
      if (r.c === 'i') reveal(r);
      if (dy > 0) { p.y = r.y - p.h; if (L.gdir > 0) { p.onGround = true; p.groundTiles.push(r); } }
      else if (dy < 0) { p.y = r.y + r.h; if (L.gdir < 0) { p.onGround = true; p.groundTiles.push(r); } }
      p.vy = 0;
    }
  }

  function interact() {
    const p = L.p, d = run.diff;
    for (const r of p.groundTiles) {
      if (r.c === 'f') { const k = r.tx +',' + r.ty; if (!L.shakes.has(k)) L.shakes.set(k, d.fallDelay); }
      if (r.c === 'b') { const k = r.tx + ',' + r.ty; if (!L.bleed.has(k)) L.bleed.set(k, 0.8 + d.fallDelay * 0.4); }
      if (r.c === 'S') { p.vy = -P.spring; p.onGround = false; p.coyote = 0; L.springs.set(r.tx +',' + r.ty, 0.3); Sound.sfx('spring'); p.sy = 1.35; p.sx = 0.72; }
    }
    const hb = { x: p.x + 2, y: p.y + 2, w: p.w - 4, h: p.h - 3 };
    const x0 = Math.floor(p.x / TS), x1 = Math.floor((p.x + p.w) / TS), y0 = Math.floor(p.y / TS), y1 = Math.floor((p.y + p.h) / TS);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = tile(x, y), tx = x * TS, ty = y * TS, k = x +',' + y;
      if (c === '^' && overlaps(hb, { x: tx + 5, y: ty + 14, w: 22, h: 18 })) return die(L.dirSpikes.has(k) ? 'snipe' : 'spike');
      if (c === 'V' && overlaps(hb, { x: tx + 5, y: ty, w: 22, h: 18 })) return die('spike');
      if (c === 'l' && overlaps(hb, { x: tx, y: ty + 8, w: TS, h: 24 })) return die('lava');
      if (!overlaps(hb, { x: tx, y: ty, w: TS, h: TS })) continue;
      if (c === 'x') { L.grid[y][x] = '.'; cacheDirty = true; burst(tx + 16, ty + 16, 10, 'star'); Sound.sfx('pop'); }
      if (c === 'h') { L.grid[y][x] = '.'; run.hearts.add(k); burst(tx + 16, ty + 16, 16, 'dot'); Sound.sfx('heart'); hooks.hud(hud()); }
      if (c === 'j') { L.grid[y][x] = '.'; L.judas = 4; burst(tx + 16, ty + 16, 16, 'dot', ['#3a0a10', '#c8102e']); Sound.sfx('drop'); hooks.say(['That soul was a liar.', 'Feeling light? You should be worried.', 'Jump. I dare you.'][Math.floor(Math.random() * 3)]); }
      if (c === 'C' && !L.cps.has(k)) { L.cps.add(k); run.checkpoint = { x, y, key: k }; Sound.sfx('check'); burst(tx + 16, ty, 14, 'star'); hooks.say('Checkpoint saved (for now)'); }
      if (c === 'c') { L.grid[y][x] = '^'; cacheDirty = true; return die('fakeCheck'); }
      if (c === 'g' && L.flipCd <= 0) { L.gdir *= -1; L.flipCd = 0.45; p.vy = 0; p.onGround = false; Sound.sfx('flip'); burst(tx + 16, ty + 16, 12, 'star'); }
      if (c === 'r') { if (L.reverse <= 0.2) { Sound.sfx('mood'); hooks.say(['Mood swing!', "Ugh, I'm in a MOOD", 'Left is right now. Deal.'][Math.floor(Math.random() * 3)]); } L.reverse = Math.max(L.reverse, 3); }
    }
    // the glass saint lets you walk through her. Jump near her and she cuts you.
    if (!p.onGround) for (let y = y0; y <= y1 + 1; y++) for (let x = x0; x <= x1; x++) if (tile(x, y) === 'G' && overlaps(hb, { x: x * TS + 6, y: y * TS - TS + 6, w: 20, h: TS * 2 - 6 })) {
      L.grid[y][x] = '.'; burst(x * TS + 16, y * TS, 24, 'dot', ['#e8eef7', '#9aa6b8', '#ffffff']); Sound.sfx('shing'); return die('saint');
    }
    const pcx = p.x + p.w / 2, pb = p.y + p.h;
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 2; x <= x1 + 2; x++) if (tile(x, y) === 'v') {
      if (Math.abs(pcx - (x * TS + 16)) < 40 && Math.abs(pb - (y + 1) * TS) < 36) { L.grid[y][x] = 'w'; L.pops.set(x +',' + y, d.popDelay); if (!d.popDelay) { L.pops.delete(x +',' + y); popSpike(x, y, '^'); } }
    }
    for (const e of L.ents) { if (p.dead) break; e.hit && e.hit(p, hb); }
  }

  function events(dt) {
    const p = L.p, cx = (p.x + p.w / 2) / TS, cy = (p.y + p.h / 2) / TS;
    for (const e of L.events) {
      if (e.fired) continue;
      if (e.wait >= 0) { e.wait -= dt; if (e.wait < 0) fire(e); continue; }
      if (e.after && !L.events.some(o => o.id === e.after && o.fired)) continue;
      if (e.t !== undefined && L.t < e.t) continue;
      if (e.x !== undefined && cx < e.x) continue;
      if (e.xl !== undefined && cx > e.xl + 1) continue;
      if (e.y !== undefined && cy > e.y + 1) continue;
      if (e.yd !== undefined && cy < e.yd) continue;
      if (e.near && Math.hypot(cx - (e.near[0] + 0.5), cy - (e.near[1] + 0.5)) > e.near[2]) continue;
      if (e.stand && !(p.onGround && p.groundTiles.some(r => r.tx === e.stand[0] && r.ty === e.stand[1]))) continue;
      if (e.delay) { e.wait = e.delay; continue; }
      fire(e);
    }
  }
  function fire(e) {
    e.fired = true;
    const d = run.diff, sp = d.speed;
    if (e.say && !e.dev) hooks.say(e.say);
    if (e.hint && d.id === 'easy') hooks.say(' ' + e.hint);
    if (e.dev) { hooks.dev(e.say, true); Sound.sfx('drop'); }
    if (e.secret) { run.done = true; Sound.sfx('lie'); hooks.secret({ deaths: run.deaths }); }
    if (e.collapse) {
      const [x1, x2, y1, y2 = y1] = e.collapse;
      for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) { const c = L.grid[y] && L.grid[y][x]; if (SOLID.has(c) || c === 'x' || c === '-') { L.grid[y][x] = '.'; L.ents.push(makeFall(x, y, (x - x1) * 0.03)); } }
      cacheDirty = true; Sound.sfx('crumble');
    }
    if (e.spikes) e.spikes.forEach(([x, y]) => popSpike(x, y, '^'));
    if (e.ceil) e.ceil.forEach(([x, y]) => popSpike(x, y, 'V'));
    if (e.fill) { const [x1, x2, y1, y2, ch] = e.fill; for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) setTile(x, y, ch); Sound.sfx('pop'); }
    if (e.clear) { const [x1, x2, y1, y2] = e.clear; for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) setTile(x, y, '.'); }
    if (e.add) e.add.forEach(([x, y, ch]) => setTile(x, y, ch));
    if (e.moveDoor && L.door) { L.door.moveTo(e.moveDoor[0], e.moveDoor[1]); Sound.sfx('whoosh'); }
    if (e.crush) L.ents.push(makeCrusher(e.crush[0], e.crush[1] || 1));
    if (e.chase) L.ents.push(makeChaser(e.chase.dir || 1, (e.chase.speed || 2) * TS * sp));
    if (e.saw) { const [x, y, vx, vy] = e.saw; L.ents.push(makeSaw(x * TS + 16, y * TS + 16, vx * TS * sp, vy * TS * sp)); Sound.sfx('saw'); }
    if (e.flip) { L.gdir *= -1; Sound.sfx('flip'); }
    if (e.reverse) { L.reverse = e.reverse; Sound.sfx('mood'); }
    if (e.dark !== undefined) L.dark = e.dark;
    if (e.shake) L.shake = Math.max(L.shake, e.shake);
    if (e.lava) L.lava = { y: L.H * TS + 40, speed: e.lava * TS * sp };
    if (e.descend) { L.ceil = { y: -TS * 3, speed: e.descend * TS * sp }; hooks.say(['It is coming down.', 'Hear that? The ceiling.', 'Faster.'][Math.floor(Math.random() * 3)]); Sound.sfx('thud'); L.shake = 6; }
  }
  function setTile(x, y, ch) { if (L.grid[y] && x >= 0 && x < L.W) { L.grid[y][x] = ch; cacheDirty = true; burst(x * TS + 16, y * TS + 16, 6, 'star'); } }
  function popSpike(x, y, ch) { if (!L.grid[y]) return; L.grid[y][x] = ch; cacheDirty = true; Sound.sfx('shing'); burst(x * TS + 16, y * TS + 24, 6, 'star'); }

  function die(cause) {
    const p = L.p; if (p.dead || L.won) return;
    p.dead = true; L.deadT = 0.85; run.deaths++;
    if (L.dir && L.dir.path.length > 60) run.lastPath = L.dir.path;
    burst(p.x + p.w / 2, p.y + p.h / 2, 26, 'dot', [Themes.get().top, '#0b0809']); Sound.sfx('die'); L.shake = 14;
    L.hitstop = 0.08; L.flash = { t: 0.5, x: p.x + p.w / 2, y: p.y + p.h / 2 }; run.irisIn = true;
    run.lastDeath = { tx: Math.floor((p.x + p.w / 2) / TS), fy: Math.floor((p.y + p.h - 2) / TS) };
    const nearExit = L.door ? Math.hypot(L.door.x + 15 - p.x, L.door.y + 23 - p.y) < TS * 4 : false;
    hooks.death(run.deaths, cause, { quick: L.t < 2, nearExit, mode: run.mode });
    hooks.hud(hud());
  }
  function win() {
    if (L.won) return;
    L.won = true; L.winT = 0.7; Sound.sfx('win');
    burst(L.p.x + 9, L.p.y + 14, 30, 'star');
  }
  function finish() {
    run.done = true;
    hooks.win({ path: L.fromStart ? packPath(L.dir && L.dir.full) : null, mode: run.mode, index: run.index, id: run.def.id, time: run.time, deaths: run.deaths, hearts: run.hearts.size, total: run.total, diff: run.diff.id, name: run.def.name, label: run.def.label });
  }
  function hud() { return run && { name: `${run.def.label} · ${run.def.name}`, deaths: run.deaths, time: run.time, hearts: run.hearts.size, total: run.total, mood: L && L.reverse > 0 }; }
  function cam(instant, dt = 0) {
    const p = L.p;
    const tx = L.W * TS <= VW ? -(VW - L.W * TS) / 2 : clamp(p.x + p.w / 2 - VW * 0.45, 0, L.W * TS - VW);
    const ty = L.H * TS <= VH ? -(VH - L.H * TS) / 2 : clamp(p.y + p.h / 2 - VH * (L.desc ? 0.36 : 0.55), 0, L.H * TS - VH);
    if (instant) { L.camX = tx; L.camY = ty; } else { const k = Math.min(1, dt * 6); L.camX += (tx - L.camX) * k; L.camY += (ty - L.camY) * k; }
  }

  // ---------- entities ----------
  function makeDoor(cx, cy, fake) {
    const e = { type: 'door', fake, w: 30, h: 46, moving: false, bob: Math.random() * 6 };
    const pos = (cx, cy) => [cx * TS + (TS - e.w) / 2, (cy + 1) * TS - e.h];
    [e.x, e.y] = pos(cx, cy); e.tx = e.x; e.ty = e.y;
    e.moveTo = (cx, cy) => { [e.tx, e.ty] = pos(cx, cy); e.moving = true; };
    e.update = dt => {
      if (!e.moving) return;
      const dx = e.tx - e.x, dy = e.ty - e.y, dist = Math.hypot(dx, dy), st = 900 * dt;
      if (dist <= st) { e.x = e.tx; e.y = e.ty; e.moving = false; burst(e.x + 15, e.y + 23, 12, 'star'); }
      else { e.x += dx / dist * st; e.y += dy / dist * st; spark(e.x + 15, e.y + 23); }
    };
    e.hit = (p, hb) => {
      if (e.moving || !overlaps(hb, { x: e.x + 7, y: e.y + 12, w: e.w - 14, h: e.h - 12 })) return;
      if (e.fake) { e.gone = true; burst(e.x + 15, e.y + 23, 20, 'star'); die('fakeDoor'); } else win();
    };
    e.draw = c => drawDoor(c, e);
    return e;
  }
  function makeSaw(x, y, vx, vy) {
    const e = { type: 'saw', x, y, r: 15, vx, vy, a: 0 };
    e.update = dt => { e.x += e.vx * dt; e.y += e.vy * dt; e.a += dt * 14; if (e.x < -80 || e.x > L.W * TS + 80 || e.y < -80 || e.y > L.H * TS + 80) e.gone = true; };
    e.hit = (p, hb) => { const nx = clamp(e.x, hb.x, hb.x + hb.w), ny = clamp(e.y, hb.y, hb.y + hb.h); if (Math.hypot(e.x - nx, e.y - ny) < e.r - 3) die('saw'); };
    e.draw = c => drawSaw(c, e);
    return e;
  }
  function makeFall(tx, ty, delay) {
    const e = { type: 'fall', solid: true, c: 'E', x: tx * TS, y: ty * TS, w: TS, h: TS, vy: 0, delay, tx, ty };
    e.update = dt => { if (e.delay > 0) { e.delay -= dt; return; } e.vy += 2200 * dt; e.y += e.vy * dt; if (e.y > L.H * TS + 100) e.gone = true; };
    e.draw = (c, th) => drawBlock(c, -99, -99, th, e.x, e.y);
    return e;
  }
  function makeCrusher(col, n) {
    const p = L.p; let start = Math.floor(L.camY / TS) - 1;
    for (let r = Math.min(Math.floor(p.y / TS) - 1, L.H - 1); r >= 0; r--) { let hit = false; for (let c = col; c < col + n; c++) if (SOLID.has(tile(c, r))) hit = true; if (hit) { start = r; break; } }
    const e = { type: 'crush', c: 'E', x: col * TS, y: start * TS, w: n * TS, h: TS, vy: 0, warn: run.diff.warn, landed: false, solid: false };
    e.update = dt => {
      if (e.landed) return;
      if (e.warn > 0) { e.warn -= dt; return; }
      e.vy = Math.min(1200, e.vy + 3200 * run.diff.speed * dt); e.y += e.vy * dt;
      const rb = Math.floor((e.y + e.h) / TS);
      for (let c = col; c < col + n; c++) if (SOLID.has(tile(c, rb)) || tile(c, rb) === '^') {
        e.y = rb * TS - e.h; e.landed = true; e.solid = true; L.shake = 8; Sound.sfx('thud');
        for (let i = 0; i < 10; i++) L.parts.push({ x: e.x + Math.random() * e.w, y: e.y + e.h, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 120, g: 400, life: 0.5, max: 0.5, col: 'rgba(180,170,170,.6)', sz: 3, shape: 'dot' });
        if (overlaps(L.p, e)) die('crush');
        break;
      }
      if (e.y > L.H * TS) e.gone = true;
    };
    e.hit = (p, hb) => { if (!e.landed && e.warn <= 0 && overlaps(hb, e)) die('crush'); };
    e.draw = (c, th) => {
      if (e.warn > 0) { c.fillStyle = `rgba(0,0,0,${0.1 + 0.08 * Math.sin(L.t * 40)})`; c.fillRect(e.x, Math.max(e.y, L.camY), e.w, VH); }
      const jx = e.warn > 0 ? (Math.random() - 0.5) * 3 : 0;
      for (let i = 0; i < n; i++) drawBlock(c, -99, -99, th, e.x + i * TS + jx, e.y);
      c.fillStyle = th.solid; c.beginPath(); for (let i = 0; i < e.w; i += 8) { c.moveTo(e.x + i + jx, e.y + e.h); c.lineTo(e.x + i + 4 + jx, e.y + e.h + 7); c.lineTo(e.x + i + 8 + jx, e.y + e.h); } c.fill();
    };
    return e;
  }
  function makeChaser(dir, speed) {
    const e = { type: 'chase', dir, speed, w: 34, x: dir > 0 ? L.camX - 60 : L.camX + VW + 26 };
    e.update = dt => { e.x += dir * speed * dt; if (e.x > L.W * TS + 100 || e.x < -200) e.gone = true; };
    e.hit = (p, hb) => { if (overlaps(hb, { x: e.x, y: -999, w: e.w, h: 99999 })) die('chase'); };
    e.draw = (c, th) => {
      const top = L.camY - 10, bot = L.camY + VH + 10;
      const gr = c.createLinearGradient(e.x - 80 * dir, 0, e.x + e.w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, th.solid);
      c.fillStyle = gr; c.fillRect(dir > 0 ? e.x - 80 : e.x, top, 80 + e.w, bot - top);
      c.fillStyle = th.solid;
      for (let y = top; y < bot; y += 18) { c.beginPath(); const bx = dir > 0 ? e.x + 10 : e.x + e.w - 10; c.moveTo(bx, y); c.lineTo(bx + dir * 24, y + 9); c.lineTo(bx, y + 18); c.fill(); }
    };
    return e;
  }
  function makePlat(tx, ty, sign) {
    const e = { type: 'plat', solid: true, c: 'E', x0: tx * TS, x: tx * TS, y: ty * TS, w: 64, h: 14, A: 2.5 * TS, sign, dx: 0 };
    e.update = () => { const nx = e.x0 + e.sign * e.A * Math.sin(L.t * Math.PI * 2 / 4.2 * run.diff.speed); e.dx = nx - e.x; e.x = nx; };
    e.draw = (c, th) => {
      c.fillStyle = th.solid; c.fillRect(e.x, e.y, e.w, 8);
    };
    return e;
  }


  // ---------- the Director: watches how you play and springs a different ambush mix every attempt ----------
  // [kind, first level it can appear on]
  const KINDS = [['snap', 0], ['ripple', 1], ['grudge', 2], ['snipe', 2], ['blade', 3], ['loiter', 3], ['hop', 4], ['cursed', 4], ['mimic', 5], ['echo', 6], ['fakewin', 8]];
  function initDirector() {
    const d = run.diff, easy = d.rank === 0;
    const lvl = run.mode === 'story' ? run.index : run.mode === 'wayup' ? 8 + run.index * 6 : run.mode === 'descent' ? 6 + run.index * 5 : 40;
    const tower = run.mode === 'wayup';
    const avail = KINDS.filter(([k, n]) => lvl >= n && !(easy && (k === 'snipe' || k === 'echo' || k === 'cursed')) && (tower ? k !== 'ripple' && k !== 'hop' : k !== 'snap'));
    for (let i = avail.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [avail[i], avail[j]] = [avail[j], avail[i]]; }
    const count = run.def.calm ? 0 : Math.min(avail.length, 1 + Math.floor(lvl / 14) + (Math.random() < 0.5 ? 1 : 0), 4);
    const picked = avail.slice(0, count).map(a => a[0]); if (tower && !picked.includes('snap')) picked.push('snap');
    L.dir = { on: new Set(picked), cd: 1.3, idle: 0, hop: false, fake: false, checked: new Set(), path: [], full: [], rec: 0,
      I: Math.min(1, 0.35 + lvl / 50) * (easy ? 0.5 : 1) * (d.rank === 2 ? 1.25 : 1) };
    L.sched = []; L.dirSpikes = new Set();
    if (L.dir.on.has('echo') && run.lastPath && run.lastPath.length > 60) L.ents.push(makeEcho(run.lastPath));
    // the level remembers where you died: her mark appears there, and it bites
    const ld = run.lastDeath;
    if (L.dir.on.has('grudge') && ld && free(ld.tx, ld.fy) && floorAt(ld.tx, ld.fy)) L.grudge = { x: ld.tx, y: ld.fy, armed: true };
    // a checkpoint is not a promise
    if (L.dir.on.has('cursed') && run.checkpoint && Math.random() < 0.6) {
      const cp = run.checkpoint; trapSpike(cp.x, cp.y, 0.75, 0.6, 0.25);
      setTimeout(() => hooks.say(['Did you think I would let you rest?', 'Move.', 'That flag was a courtesy. Not a promise.'][Math.floor(Math.random() * 3)]), 200);
    }
  }
  function schedule(t, x, y, ch, only) { L.sched.push({ t, x, y, ch, only }); }
  function runSched(dt) {
    for (const s of L.sched) {
      s.t -= dt; if (s.t > 0) continue; s.done = true;
      const cur = L.grid[s.y] && L.grid[s.y][s.x]; if (cur === undefined) continue;
      if (s.only && !s.only.includes(cur)) continue;
      L.grid[s.y][s.x] = s.ch; cacheDirty = true;
      const k = s.x + ',' + s.y;
      if (s.ch === '.') L.dirSpikes.delete(k); else L.dirSpikes.add(k);
      if (s.ch === '^') { Sound.sfx('pop'); burst(s.x * TS + 16, s.y * TS + 26, 4, 'dot', ['#6f6a70', '#2a2226']); }
    }
    L.sched = L.sched.filter(s => !s.done);
  }
  const free = (x, y) => tile(x, y) === '.' && !(L.door && Math.abs(L.door.x / TS - x) < 1.6 && Math.abs((L.door.y + L.door.h) / TS - 1 - y) < 1.6);
  const floorAt = (x, y) => { const c = tile(x, y + 1); return c === '#' || c === '-'; };
  // a spike that pops at (x,y) after `at` seconds and sinks back later
  function trapSpike(x, y, at, stay = 0.4, warn = 0.2) {
    const orig = tile(x, y) === 'C' ? 'C' : '.';
    schedule(at, x, y, 'w', ['.', 'C']);
    schedule(at + warn, x, y, '^', ['w']);
    schedule(at + warn + stay, x, y, orig, ['^', 'w']);
  }
  function director(dt) {
    const D = L.dir, p = L.p, R = Math.random;
    D.rec += dt; if (D.rec >= 1 / 30) { D.rec = 0; const q = [p.x, p.y, p.face, p.onGround ? 0 : 1, Math.min(1, Math.abs(p.vx) / P.run)]; D.path.push(q); if (D.full.length < 6000) D.full.push(q); }
    D.idle = p.onGround && Math.abs(p.vx) < 15 ? D.idle + dt : 0;
    D.cd -= dt; if (D.cd > 0 || L.gdir < 0) return;
    const tx = Math.floor((p.x + p.w / 2) / TS), fy = Math.floor((p.y + p.h - 2) / TS), I = D.I;
    const G = L.grudge;
    if (G && G.armed && p.onGround && tx === G.x && fy === G.y) { G.armed = false; trapSpike(G.x, G.y, 0.1, 0.5, 0.12); hooks.say(['You died here before.', 'Some places remember you.', 'Same spot. Same mistake.'][Math.floor(R() * 3)]); return; }
    if (D.on.has('loiter') && D.idle > 1.8) { D.idle = 0; D.cd = 3; L.ents.push(makeBlade(tx)); hooks.say(['Standing still? Bold.', "Don't get comfortable.", 'Move.'][Math.floor(R() * 3)]); return; }
    if (D.on.has('snap') && p.onGround && R() < dt * 0.55 * I) {
      const r = p.groundTiles.find(q => q.c === '-');
      if (r) {
        for (const dx of [-1, 1]) for (let x = r.tx + (dx > 0 ? 0 : -1); tile(x, r.ty) === '-'; x += dx) { L.grid[r.ty][x] = 'f'; L.shakes.set(x + ',' + r.ty, run.diff.fallDelay + 0.15); }
        cacheDirty = true; Sound.sfx('crumble'); if (R() < 0.4) hooks.say(['Hear that crack?', 'That plank is done.', 'Jump.'][Math.floor(R() * 3)]); D.cd = 2.2; return;
      }
    }
    if (D.on.has('ripple') && p.onGround && R() < dt * 0.22 * I && ripple(tx, fy, p.face || 1)) { D.cd = 4.5; return; }
    if (D.on.has('blade') && Math.abs(p.vx) > 120 && R() < dt * 0.2 * I) { L.ents.push(makeBlade(tx + (p.face || 1) * (3 + Math.floor(R() * 2)))); D.cd = 3.5; return; }
    if (D.on.has('hop') && !D.hop && L.door && !L.door.moving) {
      const dx = (L.door.x + L.door.w / 2) - (p.x + p.w / 2), dy = (L.door.y + L.door.h) - (p.y + p.h);
      if (Math.abs(dx) < TS * 3.5 && Math.abs(dy) < TS * 1.5) { D.hop = true; if (R() < 0.55 && hopDoor(Math.sign(dx) || 1)) { D.cd = 2; return; } }
    }
    if (D.on.has('mimic')) for (let y = fy - 3; y <= fy + 2; y++) for (let x = tx - 3; x <= tx + 3; x++) {
      const k = x + ',' + y; if (tile(x, y) !== 'h' || D.checked.has(k)) continue;
      D.checked.add(k); if (R() < 0.5) { L.grid[y][x] = '.'; L.ents.push(makeWraith(x * TS + 16, y * TS + 16)); hooks.say('That soul has teeth.'); D.cd = 3; return; }
    }
    if (D.on.has('fakewin') && !D.fake && L.door) {
      const dd = Math.hypot(L.door.x - p.x, L.door.y - p.y);
      if (dd < TS * 9 && dd > TS * 4) { D.fake = true; if (R() < 0.7) { hooks.fake(); D.cd = 2.5; } }
    }
  }
  // a wave of spikes rolls along the floor toward the player
  function ripple(tx, fy, face) {
    const cells = [];
    for (let i = 8; i >= -3; i--) { const x = tx + face * i; if (!free(x, fy) || !floorAt(x, fy)) { if (i > 1) { cells.length = 0; continue; } break; } cells.push(x); }
    if (cells.length < 6) return false;
    const start = run.diff.warn + 0.35, step = 0.085 / run.diff.speed;
    cells.forEach((x, i) => trapSpike(x, fy, start + i * step, 0.3, 0.16));
    L.shake = Math.max(L.shake, 3); Sound.sfx('crumble');
    if (Math.random() < 0.4) hooks.say(['The floor is breathing.', 'Jump. Now.', 'Feel that?'][Math.floor(Math.random() * 3)]);
    return true;
  }
  // predict where a jump lands and grow spikes there while the player is in the air (they can still steer)
  function maybeSnipe(p) {
    const D = L.dir; if (!D || !D.on.has('snipe') || D.cd > 0 || L.gdir < 0 || Math.random() > 0.3 * D.I) return;
    let x = p.x + p.w / 2, y = p.y + p.h, vx = p.vx, vy = -P.jump, t = 0; const h = 1 / 60;
    while (t < 2) {
      vy += (vy < 0 ? P.gUp : P.gDown) * h; if (vy > P.maxFall) vy = P.maxFall; x += vx * h; y += vy * h; t += h;
      if (vy > 0) { const cx = Math.floor(x / TS), row = Math.floor(y / TS); if (SOLID.has(tile(cx, row)) || (tile(cx, row) === '-' && (y - vy * h) <= row * TS + 0.5)) {
        if (floorAt(cx, row - 1) && free(cx, row - 1) && t > 0.3) { trapSpike(cx, row - 1, t * 0.45, 0.9, run.diff.warn * 0.6); D.cd = 3.5; }
        return; } }
      if (y > L.H * TS) return;
    }
  }
  // slide the real door a few tiles along solid ground (never over a pit)
  function hopDoor(dirAway) {
    const e = L.door, cx = Math.round((e.x - (TS - e.w) / 2) / TS), cy = Math.round((e.y + e.h) / TS) - 1;
    for (const dir of [dirAway, -dirAway]) for (let n = 5; n >= 3; n--) {
      let ok = true; for (let i = 1; i <= n; i++) { const x = cx + dir * i; if (!(tile(x, cy) === '.' && tile(x, cy - 1) !== '#' && floorAt(x, cy))) { ok = false; break; } }
      if (ok) { e.moveTo(cx + dir * n, cy); Sound.sfx('whoosh'); hooks.say(['Changed my mind.', 'Not that door. Well, that door, just… over here.', 'Almost!'][Math.floor(Math.random() * 3)]); return true; }
    }
    return false;
  }
  // the witness: a stone eye that opens and closes. Move while it watches and the floor answers.
  function makeEye(x, y) {
    const e = { type: 'eye', x, y, st: 'closed', t: 1.2 + Math.random(), open: 0, cd: 0, told: false };
    e.update = dt => {
      e.t -= dt; e.cd -= dt;
      if (e.t <= 0) {
        if (e.st === 'closed') { e.st = 'opening'; e.t = 0.6 / run.diff.speed; Sound.sfx('whisper'); }
        else if (e.st === 'opening') { e.st = 'open'; e.t = 1.3 + Math.random() * 0.8; }
        else { e.st = 'closed'; e.t = 1.6 + Math.random() * 1.2; }
      }
      const target = e.st === 'open' ? 1 : e.st === 'opening' ? 0.35 : 0;
      e.open += (target - e.open) * Math.min(1, dt * 10);
      const p = L.p; if (e.st !== 'open' || p.dead || L.won || e.cd > 0) return;
      if (Math.hypot(p.x - e.x, p.y - e.y) > TS * 14) return;
      if (Math.abs(p.vx) > 40 || !p.onGround) {
        const tx = Math.floor((p.x + p.w / 2) / TS) + (p.face || 1), fy = Math.floor((p.y + p.h - 2) / TS);
        if (p.onGround && free(tx, fy) && floorAt(tx, fy)) { trapSpike(tx, fy, 0.04, 0.5, 0.1); e.cd = 0.45; }
        if (!e.told) { e.told = true; hooks.say(['It saw you.', 'Be still when she looks.', 'Eyes on you, darling.'][Math.floor(Math.random() * 3)]); }
      }
    };
    e.draw = (c, th) => {
      const w = 22, h = 11 * e.open, p = L.p;
      c.save(); c.translate(e.x, e.y);
      Avatar.glow(c, 0, 0, 30, th.top, 0.12 + 0.25 * e.open);
      c.strokeStyle = th.spike; c.lineWidth = 2; c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, -h - 3, w, 0); c.quadraticCurveTo(0, h + 3, -w, 0); c.stroke();
      if (e.open > 0.1) {
        c.save(); c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, -h - 3, w, 0); c.quadraticCurveTo(0, h + 3, -w, 0); c.clip();
        c.fillStyle = '#d9d2d4'; c.fillRect(-w, -14, w * 2, 28);
        const dx = clamp((p.x + p.w / 2 - e.x) / 30, -10, 10), dy = clamp((p.y + p.h / 2 - e.y) / 60, -4, 4);
        c.fillStyle = th.top; c.beginPath(); c.arc(dx, dy, 7, 0, 7); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.ellipse(dx, dy, 2, 6, 0, 0, 7); c.fill(); c.restore();
      }
      c.restore();
    };
    return e;
  }
  // mirrors. The looking glass shows the truth of whatever stands behind it: hidden spikes, false floors.
  // The cracked one holds a reflection that steps out and mirrors you across the glass. Do not meet yourself.
  function makeMirror(tx, ty, wT, hT, narc) {
    const e = { type: 'mirror', narc, x: tx * TS, y: ty * TS, w: wT * TS, h: hT * TS, cd: 0, clone: 0 };
    const mx = e.x + e.w / 2;
    e.update = dt => {
      if (!narc) return;
      e.cd -= dt; if (e.clone > 0) e.clone -= dt;
      const p = L.p, d = Math.abs(p.x + p.w / 2 - mx);
      if (e.clone <= 0 && e.cd <= 0 && d < TS * 3 && d > TS * 1.2 && Math.abs(p.y + p.h - (e.y + e.h)) < TS * 3) {
        e.clone = 3.2; e.cd = 4.5; Sound.sfx('stinger'); hooks.say(['She stepped out of the glass.', 'Do not meet yourself.', 'Your reflection wants a word.'][Math.floor(Math.random() * 3)]);
      }
    };
    e.hit = (p, hb) => {
      if (!narc || e.clone <= 0.15) return;
      const cx = 2 * mx - (p.x + p.w / 2);
      if (Math.abs(cx - (p.x + p.w / 2)) < 14) die('mirror');
    };
    e.draw = (c, th) => {
      const p = L.p;
      c.save();
      // glass
      const gl = c.createLinearGradient(e.x, e.y, e.x + e.w, e.y + e.h); gl.addColorStop(0, 'rgba(200,190,220,.10)'); gl.addColorStop(0.5, 'rgba(120,100,150,.05)'); gl.addColorStop(1, 'rgba(200,190,220,.12)');
      c.fillStyle = gl; c.fillRect(e.x, e.y, e.w, e.h);
      c.beginPath(); c.rect(e.x, e.y, e.w, e.h); c.clip();
      if (!narc) {
        // the truth, in red
        const x0 = Math.floor(e.x / TS), y0 = Math.floor(e.y / TS);
        for (let y = y0; y < y0 + e.h / TS; y++) for (let x = x0; x < x0 + e.w / TS; x++) {
          const ch = tile(x, y);
          if (ch === 'v') { c.globalAlpha = 0.85; drawSpikes(c, x * TS, y * TS, { spike: th.top }, false); }
          else if (ch === 'x') { c.globalAlpha = 0.85; c.fillStyle = '#050204'; c.fillRect(x * TS, y * TS, TS, TS); c.strokeStyle = th.top; c.strokeRect(x * TS + 2, y * TS + 2, TS - 4, TS - 4); }
          else if (ch === 'i' && !L.revealed.has(x + ',' + y)) { c.globalAlpha = 0.6; c.fillStyle = th.tile; c.fillRect(x * TS, y * TS, TS, TS); }
          c.globalAlpha = 1;
        }
      }
      // your reflection: a beat late, darker than you are
      const path = L.dir && L.dir.path, q = path && path[Math.max(0, path.length - 5)];
      if (q && !p.dead) {
        const rx = narc ? 2 * mx - (p.x + p.w / 2) : q[0] + 9;
        c.globalAlpha = narc && e.clone > 0 ? 0.0 : 0.4;
        c.save(); c.translate(rx, (narc ? p.y : q[1]) + 28);
        Avatar.draw(c, avatar, 0, 1, 0.74, { t: L.t, run: q[4], air: !!q[3], face: narc ? -q[2] : q[2], flat: '#000' }); c.restore();
      }
      c.restore();
      // frame
      c.strokeStyle = narc ? th.spike : th.top; c.lineWidth = 3; c.globalAlpha = 0.85; c.strokeRect(e.x - 2, e.y - 2, e.w + 4, e.h + 4);
      c.lineWidth = 1; c.globalAlpha = 0.4; c.strokeRect(e.x + 3, e.y + 3, e.w - 6, e.h - 6); c.globalAlpha = 1;
      if (narc) { // the crack
        c.strokeStyle = th.spike; c.lineWidth = 1; c.beginPath(); c.moveTo(e.x + 10, e.y + 6); c.lineTo(e.x + 30, e.y + 40); c.lineTo(e.x + 18, e.y + 58); c.lineTo(e.x + 44, e.y + 90); c.stroke();
        if (e.clone > 0) {
          const cx = 2 * mx - (p.x + p.w / 2);
          c.save(); c.globalAlpha = Math.min(1, e.clone * 2) * 0.9; c.translate(cx, p.y + p.h);
          Avatar.draw(c, avatar, 0, 1, 0.74, { t: L.t, run: Math.min(1, Math.abs(p.vx) / P.run), air: !p.onGround, face: -p.face, flat: '#000' });
          c.restore();
          c.fillStyle = th.top; c.globalAlpha = 0.9; c.fillRect(cx - 4, p.y + 9, 2, 2); c.fillRect(cx + 2, p.y + 9, 2, 2); c.globalAlpha = 1;
        }
      }
    };
    return e;
  }
  // the iron press: on your first attempt it keeps a rhythm. After that, it slams at the exact moment
  // you walked under it last time. Repeat yourself and it gets you.
  function makePress(tx, ty) {
    run.memory = run.memory || {};
    const id = tx + ',' + ty, mem = run.memory[id], top = (ty - 4) * TS, bottom = (ty + 1) * TS - TS;
    const e = { type: 'press', x: tx * TS, w: TS * 2, h: TS, y: top, st: 'up', t: mem != null ? 99 : 1 + (tx % 5) * 0.37, mem, seen: false, solid: false, c: 'E' };
    const warn = 0.45 / run.diff.speed;
    e.update = dt => {
      const p = L.p, cx = p.x + p.w / 2, under = cx > e.x && cx < e.x + e.w;
      if (under && !e.seen && !p.dead) { e.seen = true; run.memory[id] = L.t; }
      if (e.st === 'up') {
        if (e.mem != null) { if (L.t >= e.mem - warn - 0.05) { e.st = 'warn'; e.t = warn; e.mem = null; } }
        else { e.t -= dt; if (e.t <= 0) { e.st = 'warn'; e.t = warn; } }
      } else if (e.st === 'warn') { e.t -= dt; if (e.t <= 0) { e.st = 'down'; Sound.sfx('whoosh'); } }
      else if (e.st === 'down') { e.y += 1500 * run.diff.speed * dt; if (e.y >= bottom) { e.y = bottom; e.st = 'hold'; e.t = 0.35; L.shake = Math.max(L.shake, 5); Sound.sfx('thud'); } }
      else if (e.st === 'hold') { e.t -= dt; if (e.t <= 0) e.st = 'rise'; }
      else { e.y -= 260 * dt; if (e.y <= top) { e.y = top; e.st = 'up'; e.t = 2.1 / run.diff.speed; } }
    };
    e.hit = (p, hb) => { if ((e.st === 'down' || e.st === 'hold') && overlaps(hb, { x: e.x + 2, y: e.y, w: e.w - 4, h: e.h })) die('crush'); };
    e.draw = (c, th) => {
      const jx = e.st === 'warn' ? (Math.random() - 0.5) * 3 : 0;
      c.fillStyle = th.spike; c.fillRect(e.x + e.w / 2 - 2 + jx, L.camY - 10, 4, e.y - L.camY + 10);
      c.fillStyle = th.tile; c.fillRect(e.x + jx, e.y, e.w, e.h);
      c.fillStyle = th.top; c.fillRect(e.x + jx, e.y + e.h - 4, e.w, 4);
      for (let i = 0; i < 4; i++) { c.fillStyle = th.spike; c.fillRect(e.x + 6 + i * 15 + jx, e.y + 6, 3, 3); }
      // a red eye on the press means it remembers you
      if (e.mem != null) { c.fillStyle = th.top; c.globalAlpha = 0.6 + 0.4 * Math.sin(L.t * 6); c.beginPath(); c.arc(e.x + e.w / 2 + jx, e.y + 14, 3.5, 0, 7); c.fill(); c.globalAlpha = 1; }
    };
    return e;
  }
  // pendulum blade: telegraph line, fast drop to the floor, rise back up
  function makeBlade(col) {
    const p = L.p, x = col * TS + 16;
    let floor = Math.floor((p.y + p.h) / TS); while (floor < L.H && !SOLID.has(tile(col, floor)) && tile(col, floor) !== '-') floor++;
    const e = { type: 'blade', x, top: L.camY - 60, y: L.camY - 60, bottom: floor * TS, warn: run.diff.warn + 0.3, st: 'warn', hold: 0.35 };
    if (floor >= L.H || SOLID.has(tile(col, Math.floor((p.y + p.h) / TS) - 1))) { e.gone = true; return e; }
    e.update = dt => {
      if (e.st === 'warn') { e.warn -= dt; if (e.warn <= 0) { e.st = 'drop'; Sound.sfx('whoosh'); } }
      else if (e.st === 'drop') { e.y += 1700 * run.diff.speed * dt; if (e.y + 46 >= e.bottom) { e.y = e.bottom - 46; e.st = 'hold'; L.shake = Math.max(L.shake, 5); Sound.sfx('thud'); } }
      else if (e.st === 'hold') { e.hold -= dt; if (e.hold <= 0) e.st = 'rise'; }
      else { e.y -= 500 * dt; if (e.y < e.top) e.gone = true; }
    };
    e.hit = (pp, hb) => { if (e.st !== 'warn' && e.st !== 'rise' && overlaps(hb, { x: e.x - 9, y: e.y, w: 18, h: 46 })) die('blade'); };
    e.draw = (c, th) => {
      c.fillStyle = th.spike;
      if (e.st === 'warn') { c.globalAlpha = 0.25 + 0.25 * Math.sin(L.t * 30); c.fillRect(e.x - 1, L.camY, 2, e.bottom - L.camY); c.globalAlpha = 1; return; }
      c.fillRect(e.x - 1, L.camY - 20, 2, e.y - L.camY + 24);
      c.beginPath(); c.moveTo(e.x - 8, e.y); c.lineTo(e.x + 8, e.y); c.lineTo(e.x + 11, e.y + 46); c.lineTo(e.x - 11, e.y + 40); c.closePath(); c.fill();
    };
    return e;
  }
  // a soul that turns hostile and drifts after you for a few seconds
  function makeWraith(x, y) {
    const e = { type: 'wraith', x, y, life: 4.5, sp: 75 * run.diff.speed };
    burst(x, y, 14, 'dot', ['#1a0a0e', '#5a0f1c']);
    e.update = dt => {
      e.life -= dt; if (e.life <= 0) { e.gone = true; burst(e.x, e.y, 10, 'dot', ['#1a0a0e', '#3a0a10']); return; }
      const p = L.p, dx = p.x + p.w / 2 - e.x, dy = p.y + p.h / 2 - e.y, d = Math.hypot(dx, dy) || 1;
      e.x += dx / d * e.sp * dt; e.y += dy / d * e.sp * dt + Math.sin(L.t * 6) * 0.4;
    };
    e.hit = (p, hb) => { if (Math.hypot(hb.x + hb.w / 2 - e.x, hb.y + hb.h / 2 - e.y) < 15) die('mimic'); };
    e.draw = (c, th) => {
      c.globalAlpha = Math.min(1, e.life); c.fillStyle = th.solid;
      c.beginPath(); c.moveTo(e.x - 10, e.y + 12);
      for (let i = 0; i <= 5; i++) c.lineTo(e.x - 10 + i * 4, e.y + 12 + (i % 2 ? -4 : 2));
      c.quadraticCurveTo(e.x + 12, e.y - 14, e.x, e.y - 13); c.quadraticCurveTo(e.x - 12, e.y - 14, e.x - 10, e.y + 12); c.fill();
      c.fillStyle = th.door; c.fillRect(e.x - 5, e.y - 5, 3, 3); c.fillRect(e.x + 2, e.y - 5, 3, 3); c.globalAlpha = 1;
    };
    return e;
  }
  // your previous attempt, replayed 1.2s behind you. Touch it and you die.
  // the full clean run for ghost replays (path above is cut on every death)
  function packPath(f) {
    if (!f || f.length < 20 || f.length > 2700 * 2) return null;
    const out = [];
    for (let i = 0; i < f.length; i += 2) { const q = f[i]; out.push(Math.round(q[0]), Math.round(q[1]), q[2] < 0 ? -1 : 1, q[3], Math.round(q[4] * 10)); }
    return out;
  }
  function makeGhost(g) {
    const n = Math.floor(g.p.length / 5), e = { type: 'ghost', t: 0 };
    const at = i => { i = Math.min(n - 1, i) * 5; return g.p.slice(i, i + 5); };
    e.update = dt => { e.t += dt; };
    e.draw = c => {
      const f = e.t * 15, i = Math.floor(f), a = at(i), b = at(i + 1), k = f - i;
      const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, done = i >= n - 1;
      c.save(); c.globalAlpha = done ? Math.max(0, 0.3 - (f - n) * 0.02) : 0.3;
      c.translate(x + 9, y + 28);
      Avatar.draw(c, avatar, 0, 1, 0.74, { t: L.t, run: a[4] / 10, air: !!a[3], face: a[2], flat: '#8a8f9c' });
      c.globalAlpha = done ? 0 : 0.55; c.fillStyle = '#c9ccd6'; c.font = '600 10px Cinzel, serif'; c.textAlign = 'center';
      c.fillText(g.name.slice(0, 16), 0, -34);
      c.restore();
    };
    return e;
  }
  function makeEcho(path) {
    const e = { type: 'echo', t: -1.2, i: 0, path };
    e.update = dt => { e.t += dt; if (e.t < 0) return; e.i = Math.floor(e.t * 30); if (e.i >= path.length) { const q = path[path.length - 1]; burst(q[0] + 9, q[1] + 14, 16, 'dot', ['#3a0a10', '#c8102e']); e.gone = true; } };
    e.hit = (p, hb) => { if (e.t < 0.3) return; const q = path[e.i]; if (q && overlaps(hb, { x: q[0] + 4, y: q[1] + 4, w: 10, h: 22 })) die('echo'); };
    e.draw = c => {
      if (e.t < 0) return;
      const q = path[Math.min(e.i, path.length - 1)];
      c.save(); c.globalAlpha = 0.45 + 0.1 * Math.sin(L.t * 12);
      c.translate(q[0] + 9, q[1] + 28);
      Avatar.draw(c, avatar, 0, 1, 0.74, { t: L.t, run: q[4], air: !!q[3], face: q[2], flat: '#000' });
      c.restore();
    };
    return e;
  }

  // ---------- particles ----------
  function burst(x, y, n, shape, palette) {
    const cols = palette || Themes.get().parts;
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 260; L.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 100, g: 600, life: 0.6 + Math.random() * 0.6, max: 1.2, col: cols[i % cols.length], sz: 4 + Math.random() * 5, shape }); }
  }
  function dust(p, n) { for (let i = 0; i < n; i++) L.parts.push({ x: p.x + p.w / 2, y: L.gdir > 0 ? p.y + p.h : p.y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 60 * L.gdir, g: 0, life: 0.35, max: 0.35, col: 'rgba(160,150,150,.35)', sz: 3 + Math.random() * 3, shape: 'dot' }); }
  function spark(x, y) { L.parts.push({ x, y, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, g: 0, life: 0.4, max: 0.4, col: '#fff', sz: 3, shape: 'star' }); }

  // ---------- rendering (flat: one background, one solid colour, a light door) ----------
  const SERIF = "'Cinzel', Georgia, serif";
  function isLook(x, y) { const c = tile(x, y); if (c === 'i') return L.revealed.has(x + ',' + y); return c === '#' || c === 'x' || c === 'f' || c === 'a' || c === 'b'; }
  // clean solid block; exposed tops get the realm's edge colour
  function drawBlock(g, x, y, th, px = x * TS, py = y * TS, alpha = 1, lone = false) {
    g.globalAlpha = alpha; g.fillStyle = th.tile; g.fillRect(px - 1, py - 1, TS + 2, TS + 2);
    if (lone || !isLook(x, y - 1)) { g.fillStyle = th.top; g.fillRect(px - 1, py - 1, TS + 2, 4); }
    g.globalAlpha = 1;
  }
  function drawSpikes(g, px, py, th, down, rise = 1) {
    g.fillStyle = th.spike; const base = down ? py : py + TS, dir = down ? 1 : -1, hh = 16 * rise;
    g.beginPath();
    for (let i = 0; i < 4; i++) { const bx = px + i * 8; g.moveTo(bx, base); g.lineTo(bx + 4, base + dir * hh); g.lineTo(bx + 8, base); }
    g.fill();
  }
  function drawPlank(g, px, py, w, th) {
    g.fillStyle = th.tile; g.fillRect(px, py, w, 8); g.fillStyle = th.top; g.fillRect(px, py, w, 2);
  }
  function buildCache(k) {
    const th = Themes.get();
    cache = cache || document.createElement('canvas');
    cache.width = Math.ceil(L.W * TS * k); cache.height = Math.ceil(L.H * TS * k);
    const g = cache.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, L.W * TS, L.H * TS);
    const easy = run.diff.id === 'easy';
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
      const c = L.grid[y][x];
      if (c === '#' || c === 'a' || c === 'x') drawBlock(g, x, y, th, x * TS, y * TS, c === 'x' && easy ? 0.6 : 1);
      else if (c === 'b') { drawBlock(g, x, y, th); g.fillStyle = '#5a0610'; for (let i = 0; i < 4; i++) { const dx = x * TS + 4 + hash(x, i) * 24; g.fillRect(dx, y * TS + 3, 2, 6 + hash(i, x + y) * 22); } }
      else if (c === 'i') { if (L.revealed.has(x + ',' + y)) drawBlock(g, x, y, th, x * TS, y * TS, 0.6); else if (easy) { g.strokeStyle = '#fff'; g.globalAlpha = 0.25; g.setLineDash([3, 4]); g.strokeRect(x * TS + 2, y * TS + 2, TS - 4, TS - 4); g.setLineDash([]); g.globalAlpha = 1; } }
      else if (c === '^') drawSpikes(g, x * TS, y * TS, th, false);
      else if (c === 'V') drawSpikes(g, x * TS, y * TS, th, true);
      else if (c === '-') drawPlank(g, x * TS, y * TS, TS, th);
      if (c === 'a') {
        const lab = L.labels[x + ',' + y] || '?';
        g.fillStyle = '#f3e9ea'; g.font = `700 ${lab.length > 3 ? 9 : lab.length > 2 ? 11 : 16}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(lab, x * TS + 16, y * TS + 17);
      }
    }
    cacheDirty = false; cacheK = k;
  }
  function drawDoor(c, e) {
    const th = Themes.get(), x = Math.round(e.x), y = Math.round(e.y), w = e.w, h = e.h;
    const arch = (o) => { c.beginPath(); c.moveTo(x - o, y + h); c.lineTo(x - o, y + 12); c.quadraticCurveTo(x - o, y - o, x + w / 2, y - 6 - o); c.quadraticCurveTo(x + w + o, y - o, x + w + o, y + 12); c.lineTo(x + w + o, y + h); c.closePath(); };
    const near = L.p ? Math.max(0, 1 - Math.hypot(L.p.x - x, L.p.y - y) / (TS * 9)) : 0;
    const flick = e.fake ? 0.75 + 0.25 * Math.sin(L.t * 23) * Math.sin(L.t * 7) : 1; // false doors cannot hold a steady light
    Avatar.glow(c, x + w / 2, y + h * 0.6, 44 + near * 36, th.door, (0.22 + near * 0.3) * flick);
    arch(4); c.fillStyle = th.tile; c.fill();
    arch(0); const g = c.createRadialGradient(x + w / 2, y + h * 0.75, 2, x + w / 2, y + h * 0.6, h * 0.8);
    g.addColorStop(0, th.door); g.addColorStop(0.35, th.accent + '99'); g.addColorStop(1, '#050204'); c.fillStyle = g; c.fill();
    c.strokeStyle = th.door; c.globalAlpha = 0.7; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1;
    if (e.fake && run.diff.id === 'easy') { c.fillStyle = '#fff'; c.font = `700 8px ${SERIF}`; c.textAlign = 'center'; c.fillText('FALSE', x + w / 2, y - 12); }
  }
  function drawSaw(c, e) {
    const th = Themes.get();
    c.save(); c.translate(e.x, e.y); c.rotate(e.a); c.fillStyle = th.spike; c.beginPath();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, a2 = a + Math.PI / 16; c.lineTo(Math.cos(a) * (e.r - 3), Math.sin(a) * (e.r - 3)); c.lineTo(Math.cos(a2) * (e.r + 2), Math.sin(a2) * (e.r + 2)); }
    c.closePath(); c.fill(); c.fillStyle = th.tile; c.beginPath(); c.arc(0, 0, 3.5, 0, 7); c.fill(); c.restore();
  }
  function soul(c, x, y, th, s = 1) {
    const b = 6 * s; Avatar.glow(c, x, y, 18, th.door, 0.5); c.fillStyle = th.door; c.beginPath(); c.moveTo(x, y - b); c.lineTo(x + b * 0.7, y); c.lineTo(x, y + b); c.lineTo(x - b * 0.7, y); c.closePath(); c.fill();
  }
  function drawDynamic(c, th) {
    const x0 = Math.max(0, Math.floor(L.camX / TS) - 1), x1 = Math.min(L.W - 1, Math.ceil((L.camX + VW) / TS) + 1);
    const y0 = Math.max(0, Math.floor(L.camY / TS) - 1), y1 = Math.min(L.H - 1, Math.ceil((L.camY + VH) / TS) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = L.grid[y][x], px = x * TS, py = y * TS, k = x + ',' + y;
      if (ch === 'f') { const sh = L.shakes.has(k) ? (Math.random() - 0.5) * 4 : 0; drawBlock(c, x, y, th, px + sh, py); }
      else if (ch === 'w') drawSpikes(c, px, py, th, false, 0.3 + Math.abs(Math.sin(L.t * 30)) * 0.15);
      else if (ch === 'b') {
        if (L.bleed.has(k)) { drawBlock(c, x, y, th, px + (Math.random() - 0.5) * 3, py); c.fillStyle = 'rgba(120,0,16,.55)'; c.fillRect(px, py, TS, TS); }
        const dt0 = (L.t * 0.7 + hash(x, y)) % 1; c.fillStyle = '#7a0a16'; c.globalAlpha = 1 - dt0; c.fillRect(px + 6 + hash(y, x) * 20, py + TS + dt0 * 40, 2, 4); c.globalAlpha = 1;
      } else if (ch === 'U') {
        const v = inkV(x), on = inkOn(x);
        c.globalAlpha = on ? Math.min(1, 0.45 + v * 0.6 + 0.3) : 0.12; c.fillStyle = th.tile; c.fillRect(px, py, TS, TS);
        c.fillStyle = th.top; c.fillRect(px, py, TS, on ? 3 : 1);
        if (!on) { c.strokeStyle = th.spike; c.setLineDash([2, 4]); c.strokeRect(px + 2, py + 2, TS - 4, TS - 4); c.setLineDash([]); }
        c.globalAlpha = 1;
      } else if (ch === 'G') {
        c.save(); c.globalAlpha = 0.22 + 0.06 * Math.sin(L.t * 2 + x); c.fillStyle = '#dfe6f2';
        const bx = px + 16, by = py + TS;
        c.beginPath(); c.moveTo(bx - 11, by); c.lineTo(bx - 8, by - 34); c.quadraticCurveTo(bx - 9, by - 52, bx, by - 54); c.quadraticCurveTo(bx + 9, by - 52, bx + 8, by - 34); c.lineTo(bx + 11, by); c.closePath(); c.fill();
        c.globalAlpha = 0.5; c.strokeStyle = '#eef3fb'; c.lineWidth = 1; c.stroke();
        c.beginPath(); c.ellipse(bx, by - 58, 8, 2.5, 0, 0, 7); c.stroke(); c.restore();
      } else if (ch === 'j') {
        // looks like a soul. Spins the wrong way, and has no warmth.
        const cx = px + 16, cy = py + 16 + Math.sin(L.t * 3 + x) * 2, a = -L.t * 2, b = 6;
        Avatar.glow(c, cx, cy, 14, th.door, 0.25);
        c.fillStyle = th.door; c.beginPath(); for (let i = 0; i < 4; i++) { const an = a + i * Math.PI / 2, r = i % 2 ? b * 0.7 : b; c.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); } c.closePath(); c.fill();
      }
      else if (ch === 'S') { const comp = L.springs.has(k) ? 0.5 : 1; c.fillStyle = th.solid; c.fillRect(px + 4, py + 28, 24, 4); c.fillRect(px + 13, py + 28 - 12 * comp, 6, 12 * comp); c.fillRect(px + 2, py + 28 - 12 * comp - 4, 28, 4); }
      else if (ch === 'C' || ch === 'c') {
        const on = L.cps.has(k); c.fillStyle = th.solid; c.fillRect(px + 10, py + 4, 3, 28);
        c.fillStyle = on ? th.door : th.top; c.fillRect(px + 13, py + 4, 12, 8); if (on) Avatar.glow(c, px + 19, py + 8, 16, th.door, 0.4);
      } else if (ch === 'h') soul(c, px + 16, py + 16 + Math.sin(L.t * 3 + x) * 2, th);
      else if (ch === 'g') {
        const floor = isLook(x, y + 1) || tile(x, y + 1) === '#', by = floor ? py + 28 : py, dir = floor ? -1 : 1;
        c.fillStyle = th.solid; c.fillRect(px + 2, by, 28, 4);
        c.fillStyle = th.door; c.beginPath(); const ay = by + (floor ? -4 : 8); c.moveTo(px + 10, ay); c.lineTo(px + 16, ay + dir * 7); c.lineTo(px + 22, ay); c.fill();
      } else if (ch === 'r') {
        c.fillStyle = th.solid; c.fillRect(px + 2, py + 28, 28, 4);
        c.fillStyle = th.door; c.fillRect(px + 6, py + 29, 8, 2); c.fillRect(px + 18, py + 29, 8, 2);
      } else if (ch === 'l') { c.fillStyle = th.solid; c.fillRect(px, py + 12 + Math.sin(L.t * 4 + x) * 2, TS, 22); }
    }
  }
  // her mark: three points, like a small crown scratched into the floor
  function drawMark(c, th) {
    const G = L.grudge; if (!G || !G.armed) return;
    const x = G.x * TS + 16, y = (G.y + 1) * TS - 3;
    c.save(); c.globalAlpha = 0.35 + 0.15 * Math.sin(L.t * 3); c.strokeStyle = th.top; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x - 6, y - 8); c.lineTo(x - 2, y - 3); c.lineTo(x, y - 10); c.lineTo(x + 2, y - 3); c.lineTo(x + 6, y - 8); c.lineTo(x + 9, y); c.stroke(); c.restore();
  }
  function drawPlayer(c) {
    const p = L.p, th = Themes.get(); if (p.dead) return;
    p.blinkT -= 1 / 60; let blink = false; if (p.blinkT < 0) { blink = true; if (p.blinkT < -0.12) p.blinkT = 2 + Math.random() * 3; }
    if (settings.aura) {
      const ax = p.x + p.w / 2, ay = p.y + p.h / 2, g = c.createRadialGradient(ax, ay, 2, ax, ay, 34);
      g.addColorStop(0, th.accent2 + '70'); g.addColorStop(1, th.accent2 + '00');
      c.fillStyle = g; c.fillRect(ax - 34, ay - 34, 68, 68);
    }
    c.save();
    if (L.gdir > 0) c.translate(p.x + p.w / 2, p.y + p.h); else { c.translate(p.x + p.w / 2, p.y); c.scale(1, -1); }
    Avatar.draw(c, avatar, 0, 1, 0.74, { t: L.t, run: Math.min(1, Math.abs(p.vx) / P.run), air: !p.onGround, face: p.face, sx: p.sx, sy: p.sy, blink, rim: th.accent2 });
    c.restore();
  }
  function drawParts(c) {
    for (const q of L.parts) { c.globalAlpha = Math.max(0, q.life / q.max); c.fillStyle = q.col; const s = Math.max(2, q.sz * 0.7); c.fillRect(q.x - s / 2, q.y - s / 2, s, s); }
    c.globalAlpha = 1;
  }
  function drawSigns(c, th) {
    for (const s of L.signs) {
      c.save(); c.font = `700 ${Math.round((s.size || 30) * 0.65)}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(s.text).width + 30, x = s.x * TS, y = s.y * TS;
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - w / 2, y - 18, w, 36);
      c.fillStyle = '#f3e9ea'; c.fillText(s.text.toUpperCase(), x, y + 1); c.restore();
    }
  }
  // the developer's room: furniture drawn as dark silhouettes with a little warm or green light
  function drawProps(c) {
    const t = L.t;
    for (const pr of run.def.props) {
      const x = pr.x * TS, fy = (pr.y + 1) * TS; c.save();
      if (pr.k === 'desk') {
        c.fillStyle = '#140d0f'; c.fillRect(x, fy - 62, 7 * TS, 10); c.fillRect(x + 8, fy - 52, 10, 52); c.fillRect(x + 7 * TS - 18, fy - 52, 10, 52);
        c.fillRect(x + 7 * TS - 80, fy - 52, 62, 34);
        // the monitor
        const mx = x + 70, my = fy - 62 - 84;
        c.fillStyle = '#1b1517'; c.fillRect(mx, my, 104, 80); c.fillRect(mx + 42, my + 80, 20, 6);
        const on = L.secretOff ? 0 : 0.85 + Math.sin(t * 40) * 0.05 * (Math.random() < 0.1 ? 3 : 1);
        c.fillStyle = `rgba(28,74,44,${on})`; c.fillRect(mx + 7, my + 7, 90, 62);
        c.fillStyle = `rgba(170,255,190,${on})`;
        for (let i = 0; i < 9; i++) { const w = 10 + ((i * 37 + Math.floor(t * 3)) % 60); c.fillRect(mx + 12, my + 12 + i * 6.5, w, 2.5); }
        if (Math.sin(t * 5) > 0) c.fillRect(mx + 12, my + 12 + 9 * 6.5 - 2, 6, 4);
        // a candle on the desk and a coffee cup
        c.fillStyle = '#d8cfc0'; c.fillRect(x + 20, fy - 80, 6, 18);
        c.fillStyle = `rgba(255,${170 + Math.random() * 40},90,.95)`; c.beginPath(); c.ellipse(x + 23, fy - 85, 3, 6 + Math.random() * 1.5, 0, 0, 7); c.fill();
        c.fillStyle = '#2a2023'; c.fillRect(x + 7 * TS - 52, fy - 76, 12, 14);
      } else if (pr.k === 'chair') {
        c.fillStyle = '#100a0c';
        c.fillRect(x - 4, fy - 46, 40, 8); c.fillRect(x + 14, fy - 38, 5, 30); c.fillRect(x, fy - 8, 34, 4);
        c.beginPath(); c.moveTo(x - 6, fy - 46); c.lineTo(x - 10, fy - 120); c.quadraticCurveTo(x + 2, fy - 140, x + 12, fy - 120); c.lineTo(x + 6, fy - 46); c.fill();
      } else if (pr.k === 'lamp') {
        c.fillStyle = '#120c0e'; c.fillRect(x + 12, fy - 150, 4, 150); c.fillRect(x, fy - 4, 28, 4);
        c.beginPath(); c.moveTo(x - 4, fy - 150); c.lineTo(x + 32, fy - 150); c.lineTo(x + 24, fy - 176); c.lineTo(x + 4, fy - 176); c.fill();
        c.fillStyle = 'rgba(255,190,120,.12)'; c.beginPath(); c.moveTo(x - 4, fy - 150); c.lineTo(x + 32, fy - 150); c.lineTo(x + 70, fy); c.lineTo(x - 42, fy); c.fill();
      } else if (pr.k === 'shelf') {
        c.fillStyle = '#140d0f';
        for (let i = 0; i < 3; i++) c.fillRect(x, fy - i * 46, 4 * TS, 6);
        c.fillRect(x, fy - 92, 6, 98); c.fillRect(x + 4 * TS - 6, fy - 92, 6, 98);
        const jars = [[10, 0, 14, 22], [34, 0, 10, 30], [60, 0, 20, 16], [14, 1, 18, 26], [50, 1, 12, 20], [92, 1, 16, 34], [24, 2, 30, 8]];
        for (const [jx, row, w, h] of jars) { c.fillStyle = row === 2 ? '#2a2023' : 'rgba(80,40,46,.7)'; c.fillRect(x + jx, fy - row * 46 - h, w, h); }
      } else if (pr.k === 'papers') {
        c.fillStyle = 'rgba(200,190,180,.35)';
        for (let i = 0; i < 7; i++) { c.save(); c.translate(x + i * 22 + (i % 3) * 5, fy - 2); c.rotate((i % 2 ? 0.2 : -0.15)); c.fillRect(-9, -3, 18, 3); c.restore(); }
      }
      c.restore();
    }
  }
  function drawLava(c, th) {
    const ly = L.lava.y, bot = L.camY + VH + 20; if (ly > bot) return;
    c.fillStyle = th.top; c.beginPath(); c.moveTo(L.camX - 40, bot);
    for (let x = L.camX - 40; x <= L.camX + VW + 40; x += 16) c.lineTo(x, ly + Math.sin(x * 0.04 + L.t * 3) * 4);
    c.lineTo(L.camX + VW + 40, bot); c.fill();
  }

  function drawCeil(c, th) {
    const cy = L.ceil.y, top = L.camY - 40; if (cy < top) return;
    c.fillStyle = th.tile; c.fillRect(L.camX - 40, top, VW + 80, cy - top);
    c.fillStyle = th.top; c.fillRect(L.camX - 40, cy - 4, VW + 80, 4);
    c.fillStyle = th.spike; c.beginPath();
    const x0 = Math.floor((L.camX - 40) / 16) * 16;
    for (let x = x0; x <= L.camX + VW + 40; x += 16) { c.moveTo(x, cy); c.lineTo(x + 8, cy + 14 + Math.sin(x * 0.7) * 2); c.lineTo(x + 16, cy); }
    c.fill();
  }
  function render(c, k, t) {
    const th = Themes.get();
    if (!L) { Themes.bg(c, t, 0, VW, VH, t * 20); idleGround(c, th); Themes.post(c, VW, VH); return; }
    Themes.bg(c, L.t, Math.max(0, L.H * TS - VH - L.camY), VW, VH, L.camX);
    const s = settings.shake ? L.shake : 0, p0 = L.p;
    c.save();
    if (L.zoom > 1.001) { const zx = p0.x + p0.w / 2 - L.camX, zy = p0.y + p0.h / 2 - L.camY; c.translate(zx, zy); c.scale(L.zoom, L.zoom); c.translate(-zx, -zy); }
    if (s > 0.5) { const tr = (s / 14) ** 2; c.translate(VW / 2, VH / 2); c.rotate((Math.random() - 0.5) * 0.03 * tr); c.translate(-VW / 2, -VH / 2); }
    c.translate(Math.round(-L.camX + (Math.random() - 0.5) * s), Math.round(-L.camY + (Math.random() - 0.5) * s));
    if (cacheDirty || cacheK !== k || !cache) buildCache(k);
    const LW = L.W * TS, LHt = L.H * TS;
    c.fillStyle = th.tile;
    if (L.camX < 0) c.fillRect(L.camX - 40, L.camY - 40, -L.camX + 40, VH + 80);
    if (L.camX + VW > LW) c.fillRect(LW, L.camY - 40, L.camX + VW - LW + 40, VH + 80);
    c.drawImage(cache, 0, 0, LW, LHt);
    drawDynamic(c, th);
    drawMark(c, th);
    drawSigns(c, th);
    if (run.def.props) drawProps(c);
    for (const e of L.ents) e.draw && e.draw(c, th);
    drawPlayer(c);
    drawParts(c);
    if (L.lava) drawLava(c, th);
    if (L.ceil) drawCeil(c, th);
    c.restore();
    lighting(c, k);
    if (L.reverse > 0) { c.fillStyle = `rgba(160,0,20,${0.08 + 0.04 * Math.sin(L.t * 10)})`; c.fillRect(0, 0, VW, VH); }
    if (L.zoom > 1.001) { const a = (L.zoom - 1) / 0.06 * 0.5, v = c.createRadialGradient(VW / 2, VH / 2, VH * 0.3, VW / 2, VH / 2, VH * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${a})`); c.fillStyle = v; c.fillRect(0, 0, VW, VH); }
    if (L.flash) {
      // death: a red bloom where you fell, and the image splits for a moment
      const f = L.flash.t / 0.5, fx = L.flash.x - L.camX, fy = L.flash.y - L.camY;
      const rg = c.createRadialGradient(fx, fy, 4, fx, fy, 260); rg.addColorStop(0, `rgba(200,10,30,${0.55 * f})`); rg.addColorStop(1, 'rgba(120,0,10,0)');
      c.fillStyle = rg; c.fillRect(0, 0, VW, VH);
      if (f > 0.4) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.22 * f; c.drawImage(c.canvas, 7 * f * k, 0); c.drawImage(c.canvas, -7 * f * k, 0); c.restore(); }
    }
    Themes.post(c, VW, VH);
    // ink-blot iris: closes over your corpse, opens on your next attempt
    const R = Math.hypot(VW, VH);
    if (L.p.dead && L.deadT < 0.38) { drawIris(c, L.flash ? L.flash.x - L.camX : VW / 2, L.flash ? L.flash.y - L.camY : VH / 2, R * Math.max(0, (L.deadT - 0.06) / 0.32)); }
    else if (L.irisT > 0) { const p = L.p; drawIris(c, p.x + p.w / 2 - L.camX, p.y + p.h / 2 - L.camY, R * (1 - L.irisT / 0.38)); }
  }
  // ---------- 2D lighting: a darkness layer with holes punched out around every light ----------
  let lightCv = null;
  function lighting(c, k) {
    const amb = Math.max(L.darkA * 0.97, run.def.ambient || 0);
    if (amb < 0.01) return;
    const w = Math.ceil(VW * k), h = Math.ceil(VH * k);
    if (!lightCv) lightCv = document.createElement('canvas');
    if (lightCv.width !== w || lightCv.height !== h) { lightCv.width = w; lightCv.height = h; }
    const g = lightCv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    g.fillStyle = `rgba(3,1,5,${amb})`; g.fillRect(0, 0, w, h);
    g.setTransform(k, 0, 0, k, -L.camX * k, -L.camY * k); g.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, s = 1) => { const gr = g.createRadialGradient(x, y, r * 0.15, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${s})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    const p = L.p, fl = 0.96 + Math.sin(L.t * 9) * 0.04;
    if (!p.dead) hole(p.x + p.w / 2, p.y + p.h / 2, 165 * fl);
    for (const e of L.ents) {
      if (e.type === 'door') hole(e.x + e.w / 2, e.y + e.h / 2, e.fake ? 70 + Math.random() * 20 : 105, 0.9);
      else if (e.type === 'saw') hole(e.x, e.y, 46, 0.6);
      else if (e.type === 'eye') hole(e.x, e.y, 30 + 50 * e.open, 0.8);
      else if (e.type === 'mirror') hole(e.x + e.w / 2, e.y + e.h / 2, 80, 0.5);
    }
    if (run.def.props) for (const pr of run.def.props) { const fy = (pr.y + 1) * TS; if (pr.k === 'desk' && !L.secretOff) hole(pr.x * TS + 122, fy - 106, 190, 0.85); if (pr.k === 'desk') hole(pr.x * TS + 23, fy - 85, 80, 0.7); if (pr.k === 'lamp') hole(pr.x * TS + 14, fy - 60, 130, 0.6); }
    const x0 = Math.max(0, Math.floor(L.camX / TS) - 2), x1 = Math.min(L.W - 1, Math.ceil((L.camX + VW) / TS) + 2);
    const y0 = Math.max(0, Math.floor(L.camY / TS) - 2), y1 = Math.min(L.H - 1, Math.ceil((L.camY + VH) / TS) + 2);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = L.grid[y][x];
      if (ch === 'h' || ch === 'j') hole(x * TS + 16, y * TS + 16, 60, 0.8);
      else if (ch === 'C' && L.cps.has(x + ',' + y)) hole(x * TS + 16, y * TS + 10, 80, 0.7);
      else if (ch === 'l') hole(x * TS + 16, y * TS + 16, 50, 0.6);
    }
    if (L.lava) { g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(L.camX, L.lava.y - 60, VW, VH + 120); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lightCv, 0, 0); c.restore();
  }
  function drawIris(c, cx, cy, r) {
    c.fillStyle = '#030102'; c.beginPath(); c.rect(0, 0, VW, VH);
    if (r > 1) { for (let i = 0; i <= 48; i++) { const a = -i / 48 * Math.PI * 2, rr = r * (1 + 0.12 * Math.sin(a * 5 + L.t * 3) + 0.06 * Math.sin(a * 11 - L.t * 5)); const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); }
    c.fill('evenodd');
  }
  function idleGround(c, th) { c.fillStyle = th.tile; c.fillRect(0, VH - 64, VW, 64); c.fillStyle = th.top; c.fillRect(0, VH - 64, VW, 4); }

  return {
    start, stop, restart, update, render, input, hooks, settings,
    setAvatar(a) { avatar = a; }, screenOff() { if (L) L.secretOff = true; }, setGhost(g) { ghost = g && Array.isArray(g.p) && g.p.length >= 10 ? g : null; if (ghost && L && L.fromStart && !L.ents.some(e => e.type === 'ghost')) { const e = makeGhost(ghost); e.t = L.t; L.ents.push(e); } }, markDirty() { cacheDirty = true; },
    pause(v) { paused = v; }, get paused() { return paused; }, get active() { return active; }, get run() { return run; }, get _L() { return L; },
  };
})();
