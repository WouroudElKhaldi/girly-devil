// The Labyrinth: a first-person 3D mode. A maze lit only by your lantern, floors that give way,
// a fake exit, an exit that moves, and Her: she only moves when you are not looking at her.
import * as THREE from 'three';
import { Sound } from './audio.js';
import { Themes } from './themes.js';
import { DIFFS } from './game.js';
import { getLevel } from './levels.js';

const CELL = 2, WALL_H = 2.7, EYE = 1.2, RAD = 0.28;
const WALK = 3.4, SPRINT = 5.6;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const WRITINGS = ['TURN BACK', 'SHE SEES YOU', 'NOT THIS WAY', 'EXIT  →', "DON'T BLINK", 'KEEP WALKING', 'BEHIND YOU', 'YOU WERE HERE', 'LIAR', 'RUN', 'SHE IS LONELY', '← EXIT'];
const pick = a => a[Math.floor(Math.random() * a.length)];

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// recursive backtracker on an N×N cell grid -> (2N+1)² tiles, 1 = wall; a few extra openings make loops
function genMaze(N, R) {
  const S = 2 * N + 1, g = Array.from({ length: S }, () => Array(S).fill(1));
  const seen = new Set(['0,0']), stack = [[0, 0]]; g[1][1] = 0;
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const nb = DIRS.map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < N && y < N && !seen.has(x + ',' + y));
    if (!nb.length) { stack.pop(); continue; }
    const [nx, ny, dx, dy] = nb[Math.floor(R() * nb.length)];
    g[2 * cy + 1 + dy][2 * cx + 1 + dx] = 0; g[2 * ny + 1][2 * nx + 1] = 0;
    seen.add(nx + ',' + ny); stack.push([nx, ny]);
  }
  for (let i = 0; i < Math.floor(N * 0.9); i++) {
    const x = 1 + Math.floor(R() * (S - 2)), y = 1 + Math.floor(R() * (S - 2));
    if (g[y][x] === 1 && (x % 2) !== (y % 2)) g[y][x] = 0;
  }
  return g;
}

// ---------- procedural textures ----------
export function canvasTex(size, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export const mix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; };
export function speckle(x, s, n, a) { for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 0.5})`; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); } }
export function crack(x, s, n, a) {
  x.strokeStyle = `rgba(0,0,0,${a})`; x.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    let px = s * (0.3 + Math.random() * 0.4), py = s * (0.3 + Math.random() * 0.4);
    x.beginPath(); x.moveTo(px, py);
    for (let j = 0; j < 7; j++) { px += (Math.random() - 0.5) * s * 0.25; py += (Math.random() - 0.5) * s * 0.25; x.lineTo(px, py); }
    x.stroke();
  }
}
export function wallTex(th) {
  // irregular grey stone blocks, dirty mortar, grime rising from the floor, old blood runs
  const base = mix('#57514f', th.accent, 0.05);
  return canvasTex(512, (x, s) => {
    x.fillStyle = '#1b1718'; x.fillRect(0, 0, s, s);
    let y = 0;
    while (y < s) {
      const bh = 44 + Math.random() * 40, h = Math.min(bh, s - y);
      let bx = -Math.random() * 80;
      while (bx < s) {
        const bw = 70 + Math.random() * 120, v = 0.55 + Math.random() * 0.35;
        x.fillStyle = base; x.globalAlpha = v; x.fillRect(bx + 3, y + 3, bw - 6, h - 6);
        // chipped corners
        x.globalAlpha = 0.5; x.fillStyle = '#1b1718';
        if (Math.random() < 0.4) x.fillRect(bx + 3, y + 3, 6 + Math.random() * 10, 4 + Math.random() * 6);
        bx += bw;
      }
      y += bh;
    }
    x.globalAlpha = 1;
    speckle(x, s, 9000, 0.13);
    for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.12})`; x.beginPath(); x.ellipse(Math.random() * s, Math.random() * s, 20 + Math.random() * 70, 10 + Math.random() * 40, Math.random() * 3, 0, 7); x.fill(); }
    const grime = x.createLinearGradient(0, s * 0.55, 0, s);
    grime.addColorStop(0, 'rgba(8,4,5,0)'); grime.addColorStop(1, 'rgba(8,4,5,.75)');
    x.fillStyle = grime; x.fillRect(0, 0, s, s);
    crack(x, s, 3, 0.4);
    for (let i = 0; i < 3; i++) if (Math.random() < 0.45) {
      const dx = Math.random() * s, top = Math.random() * s * 0.4, g = x.createLinearGradient(0, top, 0, s);
      g.addColorStop(0, 'rgba(90,0,10,.7)'); g.addColorStop(1, 'rgba(60,0,8,0)');
      x.fillStyle = g; x.fillRect(dx, top, 2 + Math.random() * 3, s);
    }
  });
}
export function floorTex(th, crackA = 0) {
  const base = mix('#3a3236', th.tile, 0.3);
  return canvasTex(256, (x, s) => {
    x.fillStyle = '#080506'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = base; x.globalAlpha = 0.7 + Math.random() * 0.3; x.fillRect(i * s / 2 + 3, j * s / 2 + 3, s / 2 - 6, s / 2 - 6); }
    x.globalAlpha = 1; speckle(x, s, 2200, 0.18); crack(x, s, 2, 0.35);
    if (crackA) crack(x, s, 7, crackA);
  });
}
function ceilTex() { return canvasTex(128, (x, s) => { x.fillStyle = '#0d0a0b'; x.fillRect(0, 0, s, s); speckle(x, s, 900, 0.2); }); }
function writingTex(text) {
  return canvasTex(512, (x, s) => {
    x.clearRect(0, 0, s, s);
    x.translate(s / 2, s / 2); x.rotate((Math.random() - 0.5) * 0.12);
    x.font = `${text.length > 9 ? 64 : 84}px "Pirata One", Georgia, serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(130,6,18,.92)'; x.fillText(text, 0, 0);
    const w = x.measureText(text).width;
    for (let i = 0; i < 6; i++) { const dx = -w / 2 + Math.random() * w; x.fillRect(dx, 20, 2 + Math.random() * 3, 20 + Math.random() * 70); }
  }, false);
}
export function glowTex(col) {
  return canvasTex(128, (x, s) => {
    const g = x.createRadialGradient(s / 2, s * 0.62, 2, s / 2, s * 0.62, s * 0.55);
    g.addColorStop(0, '#fff'); g.addColorStop(0.25, col); g.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
  }, false);
}

// pointed gothic arch, width w, height h
export function archShape(w, h) {
  const s = new THREE.Shape(), r = w * 0.95;
  s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - r * 0.62);
  s.quadraticCurveTo(-w / 2, h - r * 0.1, 0, h);
  s.quadraticCurveTo(w / 2, h - r * 0.1, w / 2, h - r * 0.62);
  s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
  return s;
}

export function createMaze(canvas, fx, hooks, ext) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.05, 60);
  camera.rotation.order = 'YXZ';
  let scene = null, M = null, run = null, active = false, paused = false, hudAcc = 0;
  const keys = new Set();

  // ---------- input ----------
  addEventListener('keydown', e => { if (active) keys.add(e.code); });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  document.addEventListener('mousemove', e => {
    if (!active || paused || !M || document.pointerLockElement !== canvas) return;
    M.yaw -= e.movementX * 0.0022; M.pitch = Math.max(-1.2, Math.min(1.2, M.pitch - e.movementY * 0.0022));
  });
  canvas.addEventListener('click', () => { if (active && !paused && canvas.requestPointerLock) canvas.requestPointerLock(); });
  canvas.addEventListener('contextmenu', e => { e.preventDefault(); flare(); });
  addEventListener('keydown', e => { if (active && !paused && e.code === 'KeyF') flare(); });
  // lantern flare: a burst of light that shows far down the halls, then a long weak glow
  function flare() {
    if (!M || M.dead || M.flareCd > 0) return;
    M.flare = 0.6; M.flareCd = 6; Sound.sfx('whoosh');
  }
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas && active && !paused && run && !run.done) hooks.lost && hooks.lost(); });
  let touchX = null;
  canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') touchX = e.clientX; });
  canvas.addEventListener('pointermove', e => { if (touchX !== null && M) { M.yaw -= (e.clientX - touchX) * 0.006; touchX = e.clientX; } });
  canvas.addEventListener('pointerup', () => { touchX = null; });

  // ---------- lifecycle ----------
  function start(index, diffId) {
    const def = getLevel('maze', index);
    run = { mode: 'maze', index, def, diff: DIFFS[diffId] || DIFFS.easy, deaths: 0, time: 0, hearts: new Set(), total: 0, done: false };
    build(); active = true; paused = false;
    canvas.style.display = 'block'; fx.style.display = 'block';
    hooks.hud(hud());
    hooks.say(matchMedia('(pointer: coarse)').matches ? 'Drag to look. Find the way out.' : 'Click to look. WASD to move, Shift to run, F to flare the lantern.');
  }
  function stop() {
    active = false; run = null; canvas.style.display = 'none'; fx.style.display = 'none';
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    dispose(); M = null;
  }
  function restart() { if (!run) return; run.deaths = 0; run.time = 0; run.hearts = new Set(); run.done = false; build(); hooks.hud(hud()); }
  function pause(v) { paused = v; keys.clear(); if (v && document.pointerLockElement === canvas) document.exitPointerLock(); }
  function dispose() {
    if (!scene) return;
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map && x.map.dispose(); x.bumpMap && x.bumpMap.dispose(); x.dispose(); }); });
    scene = null;
  }

  // ---------- build the level ----------
  function build() {
    dispose();
    const def = run.def, d = run.diff, i = run.index, th = Themes.get();
    const R = rng(def.seed), g = genMaze(def.N, R), S = g.length;
    const open = (x, y) => y >= 0 && x >= 0 && y < S && x < S && g[y][x] === 0;
    const nbrs = (x, y) => DIRS.filter(([dx, dy]) => open(x + dx, y + dy));
    const dist = bfs(g, 1, 1);
    let far = [1, 1]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (dist[y][x] > dist[far[1]][far[0]]) far = [x, y];
    const maxD = dist[far[1]][far[0]];
    const deadEnds = [];
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) if (open(x, y) && nbrs(x, y).length === 1 && !(x === 1 && y === 1) && !(x === far[0] && y === far[1])) deadEnds.push([x, y]);
    deadEnds.sort((a, b) => dist[b[1]][b[0]] - dist[a[1]][a[0]]);

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#020102');
    scene.fog = new THREE.FogExp2('#030102', 0.12 + (i >= 8 ? 0.03 : 0));
    scene.add(new THREE.AmbientLight('#4a4660', 0.25));
    scene.add(camera);
    const lantern = new THREE.PointLight('#ffd2a8', 7, 12, 1.5); lantern.position.set(0.25, -0.15, 0); camera.add(lantern);

    // walls (only the ones that touch a corridor)
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex(th), roughness: 0.95, metalness: 0 });
    wallMat.bumpMap = wallMat.map; wallMat.bumpScale = 2.5;
    const wallTiles = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (!open(x, y) && DIRS.some(([dx, dy]) => open(x + dx, y + dy))) wallTiles.push([x, y]);
    const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, WALL_H, CELL), wallMat, wallTiles.length);
    const m4 = new THREE.Matrix4();
    wallTiles.forEach(([x, y], k) => { m4.makeTranslation(x * CELL + 1, WALL_H / 2, y * CELL + 1); walls.setMatrixAt(k, m4); });
    scene.add(walls);

    // trap floors: straight corridor tiles, away from start and exit
    const corridors = [];
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      if (!open(x, y) || dist[y][x] < 4 || Math.abs(x - far[0]) + Math.abs(y - far[1]) < 3) continue;
      const n = nbrs(x, y); if (n.length === 2 && n[0][0] === -n[1][0] && n[0][1] === -n[1][1]) corridors.push([x, y]);
    }
    const pitCount = Math.min(Math.floor(corridors.length / 3), 2 + Math.floor(i * 1.3));
    const pitSet = new Set();
    for (let k = 0; k < pitCount && corridors.length; k++) { const [x, y] = corridors.splice(Math.floor(R() * corridors.length), 1)[0]; if (![...pitSet].some(s => { const [a, b] = s.split(',').map(Number); return Math.abs(a - x) + Math.abs(b - y) < 3; })) pitSet.add(x + ',' + y); }

    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex(th), roughness: 0.9 }); floorMat.bumpMap = floorMat.map; floorMat.bumpScale = 1.5;
    const trapMat = new THREE.MeshStandardMaterial({ map: floorTex(th, [0.95, 0.45, 0][d.rank]), roughness: 0.9 }); trapMat.bumpMap = trapMat.map; trapMat.bumpScale = 1.5;
    const plane = new THREE.PlaneGeometry(CELL, CELL); plane.rotateX(-Math.PI / 2);
    const floorTiles = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (open(x, y) && !pitSet.has(x + ',' + y)) floorTiles.push([x, y]);
    const floors = new THREE.InstancedMesh(plane, floorMat, floorTiles.length);
    floorTiles.forEach(([x, y], k) => { m4.makeTranslation(x * CELL + 1, 0, y * CELL + 1); floors.setMatrixAt(k, m4); });
    scene.add(floors);
    const pits = [...pitSet].map(s => {
      const [x, y] = s.split(',').map(Number);
      const mesh = new THREE.Mesh(plane, trapMat); mesh.position.set(x * CELL + 1, 0, y * CELL + 1); scene.add(mesh);
      return { x, y, mesh, state: 'idle', t: 0 };
    });
    const ceilT = ceilTex(); ceilT.repeat.set(S, S);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(S * CELL, S * CELL), new THREE.MeshStandardMaterial({ map: ceilT, roughness: 1 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(S, WALL_H, S); scene.add(ceil);

    // blood writing on walls next to corridors
    const writeCount = 3 + Math.floor(i / 2);
    const faces = [];
    for (const [x, y] of wallTiles) for (const [dx, dy] of DIRS) if (open(x + dx, y + dy) && dist[y + dy][x + dx] > 2) faces.push([x, y, dx, dy]);
    for (let k = 0; k < writeCount && faces.length; k++) {
      const [x, y, dx, dy] = faces.splice(Math.floor(R() * faces.length), 1)[0];
      const mat = new THREE.MeshBasicMaterial({ map: writingTex(WRITINGS[Math.floor(R() * WRITINGS.length)]), transparent: true, depthWrite: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), mat);
      m.position.set(x * CELL + 1 + dx * 1.01, 1.45, y * CELL + 1 + dy * 1.01); m.rotation.y = Math.atan2(dx, dy);
      scene.add(m);
    }

    // exits (one real, one fake) + souls + candles at dead ends
    const used = new Set();
    const takeEnd = (minFrac) => { const c = deadEnds.find(([x, y]) => !used.has(x + ',' + y) && dist[y][x] >= maxD * minFrac); if (c) used.add(c[0] + ',' + c[1]); return c; };
    const exit = makeArch(far, th.accent, open, true); scene.add(exit.group);
    const fakeAt = takeEnd(0.45);
    const fake = fakeAt ? makeArch(fakeAt, th.accent, open, false) : null; if (fake) scene.add(fake.group);
    const souls = [];
    const soulMat = new THREE.MeshBasicMaterial({ color: th.accent2 });
    for (let k = 0; k < 3; k++) {
      const c = deadEnds.filter(([x, y]) => !used.has(x + ',' + y))[Math.floor(R() * Math.max(1, deadEnds.length - used.size))]; if (!c) break;
      used.add(c[0] + ',' + c[1]);
      const key = c[0] + ',' + c[1]; if (run.hearts.has(key)) { souls.push(null); continue; }
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), soulMat); m.position.set(c[0] * CELL + 1, 1.1, c[1] * CELL + 1); scene.add(m);
      souls.push({ key, mesh: m });
    }
    run.total = souls.length;
    const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb060', fog: false }), waxMat = new THREE.MeshStandardMaterial({ color: '#d8cfc0', roughness: 0.6 });
    for (const [x, y] of deadEnds) if (!used.has(x + ',' + y) && R() < 0.7) {
      for (let k = 0; k < 3; k++) {
        const h = 0.12 + R() * 0.2, wax = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, h, 8), waxMat);
        const px = x * CELL + 1 + (R() - 0.5) * 0.9, pz = y * CELL + 1 + (R() - 0.5) * 0.9;
        wax.position.set(px, h / 2, pz); scene.add(wax);
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), flameMat); fl.scale.y = 1.8; fl.position.set(px, h + 0.04, pz); scene.add(fl);
      }
    }

    // Her
    const brideCount = i === 0 ? 0 : (d.rank === 2 && i >= 6) || i >= 8 ? 2 : 1;
    const brides = [];
    for (let k = 0; k < brideCount; k++) { const b = makeBride(); scene.add(b.group); brides.push(b); }

    const [sx, sy] = [1, 1], [fdx, fdy] = nbrs(1, 1)[0] || [1, 0];
    M = {
      g, S, open, dist, maxD, deadEnds, used, lantern, exit, fake, souls, pits, brides,
      px: sx * CELL + 1, pz: sy * CELL + 1, yaw: Math.atan2(-fdx, -fdy), pitch: 0, bob: 0, stamina: 1,
      t: 0, dead: null, won: 0, flare: 0, flareCd: 0, scrapeT: 0, fogBase: new THREE.Color('#030102'), fogDanger: new THREE.Color('#2a0408'), hopDone: false, fakeDone: false, black: 0, blackT: 10 + R() * 6, beatT: 0, sting: 0, lastSeen: false,
      bSpeed: [2.1, 2.7, 3.2][d.rank] + i * 0.07,
      fall: [0.75, 0.58, 0.46][d.rank],
    };
    for (const b of brides) spawnBride(b, 0.5);
  }

  function bfs(g, sx, sy) {
    const S = g.length, D = Array.from({ length: S }, () => Array(S).fill(-1)), q = [[sx, sy]]; D[sy][sx] = 0;
    for (let h = 0; h < q.length; h++) {
      const [x, y] = q[h];
      for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (g[ny] && g[ny][nx] === 0 && D[ny][nx] < 0) { D[ny][nx] = D[y][x] + 1; q.push([nx, ny]); } }
    }
    return D;
  }

  function makeArch([x, y], col, open, real) {
    const [dx, dy] = DIRS.find(([a, b]) => open(x + a, y + b)) || [0, 1];
    const group = new THREE.Group();
    const frameShape = archShape(1.5, 2.35), hole = archShape(1.1, 2.05);
    frameShape.holes.push(new THREE.Path(hole.getPoints(24)));
    const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.22, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#2a2226', roughness: 0.8 }));
    const inner = new THREE.Mesh(new THREE.ShapeGeometry(hole, 24), new THREE.MeshBasicMaterial({ map: glowTex(col), fog: false }));
    inner.position.z = 0.05;
    // map the glow texture onto the arch opening
    const uv = inner.geometry.attributes.uv, pos = inner.geometry.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (pos.getX(k) + 0.55) / 1.1, pos.getY(k) / 2.05);
    group.add(frame, inner);
    const light = new THREE.PointLight(col, 5, 7, 1.6); light.position.set(0, 1.2, 0.8); group.add(light);
    group.position.set(x * CELL + 1 - dx * 0.85, 0, y * CELL + 1 - dy * 0.85);
    group.rotation.y = Math.atan2(dx, dy);
    return { group, light, inner, x, y, real, sink: 0 };
  }
  function moveArch(a, [x, y]) {
    const [dx, dy] = DIRS.find(([p, q]) => M.open(x + p, y + q)) || [0, 1];
    a.x = x; a.y = y; a.group.position.set(x * CELL + 1 - dx * 0.85, 0, y * CELL + 1 - dy * 0.85); a.group.rotation.y = Math.atan2(dx, dy);
  }

  // tattered edges: drag the bottom ring of a cylinder/cone down by random amounts
  function ragged(geo, minY, len, jitter) {
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k); if (y > minY) continue;
      p.setY(k, y - Math.random() * len);
      p.setX(k, p.getX(k) * (1 + (Math.random() - 0.5) * jitter)); p.setZ(k, p.getZ(k) * (1 + (Math.random() - 0.5) * jitter));
    }
    geo.computeVertexNormals(); return geo;
  }
  function makeBride() {
    const group = new THREE.Group();
    const black = new THREE.MeshStandardMaterial({ color: '#0a0607', roughness: 1, side: THREE.DoubleSide });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#070405', roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide });
    const skin = new THREE.MeshStandardMaterial({ color: '#7d7470', roughness: 0.9 });
    const dress = new THREE.Mesh(ragged(new THREE.ConeGeometry(0.46, 1.6, 28, 4, true), -0.7, 0.25, 0.25), black); dress.position.y = 0.85;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.55, 14), black); torso.position.y = 1.8;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), black); head.position.y = 2.17; head.scale.set(0.95, 1.2, 1);
    // long wet hair hanging over the face, in strands
    const hair = new THREE.Mesh(ragged(new THREE.CylinderGeometry(0.16, 0.25, 1.0, 40, 3, true), -0.2, 0.55, 0.35), hairMat); hair.position.y = 1.83;
    const armG = new THREE.CylinderGeometry(0.028, 0.022, 1.05, 6);
    const armL = new THREE.Mesh(armG, skin), armR = new THREE.Mesh(armG, skin);
    armL.position.set(-0.21, 1.5, 0.1); armR.position.set(0.21, 1.5, 0.1); armL.rotation.set(-0.3, 0, 0.06); armR.rotation.set(-0.3, 0, -0.06);
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff1f33', fog: false });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat), eyeR = eyeL.clone();
    eyeL.position.set(-0.05, 2.2, 0.19); eyeR.position.set(0.05, 2.2, 0.19);
    group.add(dress, torso, hair, head, armL, armR, eyeL, eyeR);
    return { group, x: 0, z: 0, path: [], pathT: 0, seen: false, frozen: 0 };
  }
  function spawnBride(b, minFrac) {
    const pt = tileOf(M.px, M.pz), D = bfs(M.g, pt[0], pt[1]);
    let best = 0; for (const row of D) for (const v of row) best = Math.max(best, v);
    const cands = [];
    for (let y = 0; y < M.S; y++) for (let x = 0; x < M.S; x++) if (D[y][x] >= Math.max(6, best * minFrac)) cands.push([x, y]);
    const c = cands.length ? pick(cands) : [M.S - 2, M.S - 2];
    b.x = c[0] * CELL + 1; b.z = c[1] * CELL + 1; b.path = []; b.pathT = 0; b.frozen = 2.5;
  }

  const tileOf = (x, z) => [Math.floor(x / CELL), Math.floor(z / CELL)];
  const wallAt = (x, z) => { const [tx, tz] = tileOf(x, z); return !M.open(tx, tz); };
  function los(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.15);
    for (let s = 1; s < n; s++) { const t = s / n; if (wallAt(ax + (bx - ax) * t, az + (bz - az) * t)) return false; }
    return true;
  }
  function inView(x, z) {
    const dx = x - M.px, dz = z - M.pz, dd = Math.hypot(dx, dz);
    if (dd < 0.01) return true;
    if (dd > 15 || M.black > 0) return false;
    const fx = -Math.sin(M.yaw), fz = -Math.cos(M.yaw);
    const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect);
    if ((dx * fx + dz * fz) / dd < Math.cos(hfov / 2 + 0.15)) return false;
    return los(M.px, M.pz, x, z);
  }
  function nextStep(b) {
    // BFS from her tile to yours, keep the next couple of tile centers
    const [bx, bz] = tileOf(b.x, b.z), [px, pz] = tileOf(M.px, M.pz);
    const S = M.S, prev = new Map(), q = [[bx, bz]]; prev.set(bx + ',' + bz, null);
    for (let h = 0; h < q.length; h++) {
      const [x, y] = q[h]; if (x === px && y === pz) break;
      for (const [dx, dy] of DIRS) { const k = (x + dx) + ',' + (y + dy); if (M.open(x + dx, y + dy) && !prev.has(k)) { prev.set(k, [x, y]); q.push([x + dx, y + dy]); } }
    }
    const path = []; let cur = [px, pz];
    while (cur && !(cur[0] === bx && cur[1] === bz)) { path.unshift(cur); cur = prev.get(cur[0] + ',' + cur[1]); }
    b.path = path.map(([x, y]) => [x * CELL + 1, y * CELL + 1]);
  }

  // ---------- update ----------
  function update(dt) {
    if (!active || paused || !M || run.done) return;
    dt = Math.min(dt, 1 / 30);
    M.t += dt;
    if (M.dead) return dying(dt);
    if (M.won) { M.won -= dt; fx.style.background = `rgba(0,0,0,${1 - M.won / 0.9})`; fx.style.opacity = 1; if (M.won <= 0) finish(); return; }
    run.time += dt;
    move(dt);
    lantern(dt);
    pitsTick(dt);
    exitsTick(dt);
    soulsTick();
    bridesTick(dt);
    fx.style.opacity = 1;
    fx.style.background = `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,.75) 100%)`;
    hudAcc += dt; if (hudAcc > 0.1) { hudAcc = 0; hooks.hud(hud()); }
  }
  function move(dt) {
    const k = c => keys.has(c);
    const touch = keys.size === 0;
    let fwd = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
    const str = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0);
    let turn = (k('ArrowLeft') ? 1 : 0) - (k('ArrowRight') ? 1 : 0);
    if (touch) { if (ext.jump) fwd = 1; turn = (ext.left ? 1 : 0) - (ext.right ? 1 : 0); }
    M.yaw += turn * 2.4 * dt;
    const wantRun = (k('ShiftLeft') || k('ShiftRight')) && fwd > 0;
    const running = wantRun && M.stamina > 0.05;
    M.stamina = Math.max(0, Math.min(1, M.stamina + (running ? -0.28 : 0.16) * dt));
    const sp = running ? SPRINT : WALK;
    const sn = Math.sin(M.yaw), cs = Math.cos(M.yaw);
    let vx = (-sn * fwd + cs * str), vz = (-cs * fwd - sn * str);
    const len = Math.hypot(vx, vz); if (len > 1) { vx /= len; vz /= len; }
    slide(vx * sp * dt, 0); slide(0, vz * sp * dt);
    const moving = len > 0.1;
    M.bob += (moving ? sp * 2.2 : 0) * dt;
    M.stepT = (M.stepT || 0) - (moving ? dt * (running ? 1.6 : 1) : 0);
    if (moving && M.stepT <= 0) { M.stepT = 0.42; Sound.sfx('land'); }
  }
  function slide(dx, dz) {
    M.px += dx; M.pz += dz;
    const [tx, tz] = tileOf(M.px, M.pz);
    for (let y = tz - 1; y <= tz + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) {
      if (M.open(x, y)) continue;
      const minX = x * CELL, maxX = minX + CELL, minZ = y * CELL, maxZ = minZ + CELL;
      const cx = Math.max(minX, Math.min(M.px, maxX)), cz = Math.max(minZ, Math.min(M.pz, maxZ));
      const ox = M.px - cx, oz = M.pz - cz, d2 = ox * ox + oz * oz;
      if (d2 < RAD * RAD) {
        const dd = Math.sqrt(d2) || 0.0001, push = RAD - dd;
        if (dd > 0.0001) { M.px += ox / dd * push; M.pz += oz / dd * push; } else { M.px -= dx; M.pz -= dz; }
      }
    }
  }
  function lantern(dt) {
    const i = run.index;
    if (i >= 3) {
      M.blackT -= dt;
      if (M.blackT <= 0 && M.black <= 0) { M.black = [1.0, 1.6, 2.3][run.diff.rank] + 0.8; M.blackT = (run.diff.rank === 2 ? 9 : 13) + Math.random() * 7; if (Math.random() < 0.5) hooks.say(pick(['Lights out.', 'Shh.', 'Do you hear her?', 'Oops. My hand slipped.'])); }
    }
    if (M.black > 0) M.black -= dt;
    const flicker = 0.9 + 0.1 * Math.sin(M.t * 13) * Math.sin(M.t * 7.3);
    let k = flicker;
    // the last part of a blackout is total dark; the first 0.8s the lantern stutters
    if (M.black > 0) k = M.black > [1.0, 1.6, 2.3][run.diff.rank] ? (Math.random() < 0.45 ? flicker : 0.05) : 0;
    M.flareCd -= dt;
    let reach = 12, boost = 1;
    if (M.flare > 0) { M.flare -= dt; boost = 3.2; reach = 30; }
    else if (M.flareCd > 2) { boost = 0.45; reach = 6; } // the oil is spent for a while
    M.lantern.intensity = 7 * k * boost * (M.dead ? 0.4 : 1); M.lantern.distance = reach;
    scene.fog.density = (0.12 + (run.index >= 8 ? 0.03 : 0)) * (M.flare > 0 ? 0.45 : 1);
  }
  function pitsTick(dt) {
    const [tx, tz] = tileOf(M.px, M.pz);
    for (const p of M.pits) {
      if (p.state === 'idle' && p.x === tx && p.y === tz) { p.state = 'crack'; p.t = M.fall; Sound.sfx('crumble'); if (Math.random() < 0.3) hooks.say(pick(['Hear that?', 'Keep moving.', 'Crack.'])); }
      else if (p.state === 'crack') {
        p.t -= dt; p.mesh.position.y = (Math.random() - 0.5) * 0.03;
        if (p.t <= 0) { p.state = 'fall'; p.t = 4; p.v = 0; Sound.sfx('thud'); if (p.x === tx && p.y === tz) return die('pit'); }
      } else if (p.state === 'fall') {
        p.v += 12 * dt; p.mesh.position.y -= p.v * dt; p.t -= dt;
        if (p.x === tx && p.y === tz) return die('pit');
        if (p.t <= 0) { p.state = 'idle'; p.mesh.position.y = 0; }
      }
    }
  }
  function exitsTick(dt) {
    const near = a => Math.hypot(a.group.position.x - M.px, a.group.position.z - M.pz);
    const glow = 4.5 + Math.sin(M.t * 3) * 1;
    M.exit.light.intensity = glow;
    if (M.fake && !M.fakeDone) M.fake.light.intensity = glow;
    if (M.fake && !M.fakeDone && near(M.fake) < 1.0) {
      M.fakeDone = true; Sound.sfx('lie'); hooks.fake && hooks.fake();
      hooks.say(pick(['Not this one.', 'Wrong door, darling.', 'Did you really think it would be that easy?']));
      M.fake.light.intensity = 0; M.fake.inner.visible = false;
      // and she is suddenly much closer
      if (M.brides[0]) { spawnBride(M.brides[0], 0.25); M.brides[0].frozen = 0.6; }
    }
    if (M.fakeDone && M.fake && M.fake.sink < 1) { M.fake.sink = Math.min(1, M.fake.sink + dt * 0.6); M.fake.group.position.y = -M.fake.sink * 2.5; }
    const de = near(M.exit);
    if (run.index >= 5 && !M.hopDone && de < 4.5 && los(M.px, M.pz, M.exit.group.position.x, M.exit.group.position.z)) {
      M.hopDone = true;
      const pt = tileOf(M.px, M.pz), D = bfs(M.g, pt[0], pt[1]);
      const c = M.deadEnds.filter(([x, y]) => !M.used.has(x + ',' + y) && D[y][x] > 6).sort((a, b) => D[b[1]][b[0]] - D[a[1]][a[0]])[0];
      if (c) { M.used.add(c[0] + ',' + c[1]); moveArch(M.exit, c); Sound.sfx('whoosh'); hooks.say(pick(['Not yet.', 'Changed my mind.', 'Catch me.'])); }
      return;
    }
    if (de < 0.95) win();
  }
  function soulsTick() {
    for (const s of M.souls) {
      if (!s || s.taken) continue;
      s.mesh.rotation.y += 0.03; s.mesh.position.y = 1.1 + Math.sin(M.t * 2 + s.mesh.position.x) * 0.06;
      if (Math.hypot(s.mesh.position.x - M.px, s.mesh.position.z - M.pz) < 0.7) {
        s.taken = true; s.mesh.visible = false; run.hearts.add(s.key); Sound.sfx('heart'); hooks.hud(hud());
        if (M.brides[0] && Math.random() < 0.5) hooks.say(pick(['She felt that.', 'That was hers.', 'Greedy.']));
      }
    }
  }
  function bridesTick(dt) {
    let anySeen = false, minD = 99;
    for (const b of M.brides) {
      const dd = Math.hypot(b.x - M.px, b.z - M.pz);
      minD = Math.min(minD, dd);
      b.seen = inView(b.x, b.z);
      if (b.seen) anySeen = true;
      b.frozen -= dt;
      if (!b.seen && b.frozen <= 0) {
        b.pathT -= dt; if (b.pathT <= 0 || !b.path.length) { nextStep(b); b.pathT = 0.25; }
        let step = M.bSpeed * (M.black > 0 ? 1.4 : 1) * dt;
        while (step > 0 && b.path.length) {
          const [tx, tz] = b.path[0], ex = tx - b.x, ez = tz - b.z, el = Math.hypot(ex, ez);
          if (el <= step) { b.x = tx; b.z = tz; b.path.shift(); step -= el; } else { b.x += ex / el * step; b.z += ez / el * step; step = 0; }
        }
        if (!b.path.length && dd < CELL) { const ex = M.px - b.x, ez = M.pz - b.z, el = Math.hypot(ex, ez) || 1; b.x += ex / el * Math.min(el, step); b.z += ez / el * Math.min(el, step); }
      }
      b.group.position.set(b.x, 0, b.z);
      b.group.rotation.y = Math.atan2(M.px - b.x, M.pz - b.z);
      if (dd < 0.75) { M.killer = b; return die('taken'); }
    }
    // her steps: panned to where she is, muffled when a wall is between you
    if (minD < 11 && M.brides.length) {
      M.scrapeT -= dt;
      const b = M.brides.reduce((a, c) => (Math.hypot(c.x - M.px, c.z - M.pz) < Math.hypot(a.x - M.px, a.z - M.pz) ? c : a));
      if (M.scrapeT <= 0 && !b.seen && b.frozen <= 0) {
        M.scrapeT = 0.55;
        const rx = Math.cos(M.yaw), rz = -Math.sin(M.yaw);
        const pan = ((b.x - M.px) * rx + (b.z - M.pz) * rz) / Math.max(1, minD);
        Sound.scrape(pan, los(M.px, M.pz, b.x, b.z));
      }
    }
    // the air turns red as she closes in
    scene.fog.color.lerpColors(M.fogBase, M.fogDanger, Math.max(0, 1 - minD / 12));
    M.sting -= dt;
    if (anySeen && !M.lastSeen && minD < 7 && M.sting <= 0) { Sound.sfx('stinger'); M.sting = 5; }
    M.lastSeen = anySeen;
    if (minD < 10) { M.beatT -= dt; if (M.beatT <= 0) { Sound.sfx('beat'); M.beatT = 0.35 + minD * 0.09; } }
    if (minD < 4 && Math.random() < dt * 0.15) Sound.sfx('whisper');
  }

  function die(cause) {
    if (M.dead) return;
    M.dead = { t: 1.1, cause }; run.deaths++;
    if (document.pointerLockElement === canvas && cause === 'taken') Sound.sfx('stinger'); else Sound.sfx('die');
    hooks.death(run.deaths, cause); hooks.hud(hud());
  }
  function dying(dt) {
    const D = M.dead; D.t -= dt;
    const k = 1 - D.t / 1.1;
    fx.style.opacity = 1;
    fx.style.background = `radial-gradient(ellipse at center, rgba(120,0,12,${0.2 + k * 0.5}) 20%, rgba(10,0,2,${0.6 + k * 0.4}) 100%)`;
    if (D.cause === 'pit') M.fallY = (M.fallY || 0) + dt * 9 * k;
    if (D.cause === 'taken' && M.killer) {
      // she is right in your face
      const b = M.killer, fxv = -Math.sin(M.yaw), fzv = -Math.cos(M.yaw);
      b.x = M.px + fxv * 0.5; b.z = M.pz + fzv * 0.5; b.group.position.set(b.x, EYE - 2.2 + 0.05 + Math.sin(M.t * 40) * 0.01, b.z);
      b.group.rotation.y = Math.atan2(M.px - b.x, M.pz - b.z);
      M.pitch += (0 - M.pitch) * Math.min(1, dt * 10);
    }
    if (D.t <= 0) respawn();
  }
  function respawn() {
    M.dead = null; M.fallY = 0; M.killer = null; M.black = 0; M.stamina = 1;
    const [fdx, fdy] = DIRS.find(([a, b]) => M.open(1 + a, 1 + b)) || [1, 0];
    M.px = CELL + 1; M.pz = CELL + 1; M.yaw = Math.atan2(-fdx, -fdy); M.pitch = 0;
    for (const p of M.pits) { p.state = 'idle'; p.mesh.position.y = 0; }
    for (const b of M.brides) spawnBride(b, 0.5);
    M.fakeDone = false; M.hopDone = false;
    if (M.fake) { M.fake.sink = 0; M.fake.group.position.y = 0; M.fake.inner.visible = true; }
    hooks.hud(hud());
  }
  function win() { if (M.won) return; M.won = 0.9; Sound.sfx('win'); }
  function finish() {
    run.done = true;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    const def = run.def;
    hooks.win({ mode: 'maze', index: run.index, id: 'maze-' + run.index, time: run.time, deaths: run.deaths, hearts: run.hearts.size, total: run.total, diff: run.diff.id, name: def.name, label: def.label });
  }
  function hud() { return run && { name: `${run.def.label} · ${run.def.name}`, deaths: run.deaths, time: run.time, hearts: run.hearts.size, total: run.total, mood: false, stamina: M ? M.stamina : 1 }; }

  // ---------- render ----------
  function render() {
    if (!active || !M || !scene) return;
    const bobY = Math.sin(M.bob) * 0.045, bobX = Math.cos(M.bob * 0.5) * 0.03;
    camera.position.set(M.px + bobX * Math.cos(M.yaw), EYE + bobY - (M.fallY || 0), M.pz - bobX * Math.sin(M.yaw));
    camera.rotation.set(M.pitch, M.yaw, M.dead && M.dead.cause === 'pit' ? Math.min(0.6, (1.1 - M.dead.t) * 0.8) : 0);
    renderer.render(scene, camera);
  }
  function resize(w, h, dpr) {
    renderer.setPixelRatio(Math.min(dpr, 1.5)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  return {
    start, stop, restart, update, render, resize, pause, hooks,
    // dev only: put Her a few steps ahead of the camera
    _peek(d = 3) { const b = M && M.brides[0]; if (!b) return; b.x = M.px - Math.sin(M.yaw) * d; b.z = M.pz - Math.cos(M.yaw) * d; b.frozen = 99; },
    get active() { return active; }, get paused() { return paused; }, get run() { return run; },
  };
}
