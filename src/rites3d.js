// Two first-person rites that share one engine:
//  - The Procession: you walk in a line of hooded mourners down a cathedral nave toward her altar.
//    Move only when they move. Stay in line. Never look at the one who turns around.
//  - The Bellfry: a spiral stair inside a bell tower. Pendulum blades, missing steps, gargoyles that
//    blow out your lantern, and every toll of the great bell tears away the stair below you.
import * as THREE from 'three';
import { Sound } from './audio.js';
import { Themes } from './themes.js';
import { DIFFS } from './game.js';
import { getLevel } from './levels.js';
import { rng, canvasTex, speckle, crack, wallTex, floorTex, glowTex, archShape } from './maze3d.js';

const EYE = 1.62, RAD = 0.3;
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- textures ----------
function carpetTex() {
  return canvasTex(256, (x, s) => {
    x.fillStyle = '#3a060c'; x.fillRect(0, 0, s, s);
    x.fillStyle = '#20030a'; x.fillRect(0, 0, 18, s); x.fillRect(s - 18, 0, 18, s);
    x.strokeStyle = 'rgba(150,110,60,.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(24, 0); x.lineTo(24, s); x.moveTo(s - 24, 0); x.lineTo(s - 24, s); x.stroke();
    speckle(x, s, 1600, 0.25);
    for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(Math.random() * s, Math.random() * s, 10 + Math.random() * 30, 6 + Math.random() * 14, Math.random() * 3, 0, 7); x.fill(); }
  });
}
function woodTex() {
  return canvasTex(256, (x, s) => {
    x.fillStyle = '#1c120f'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '90,60,45'},${0.15 + Math.random() * 0.2})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); const y = Math.random() * s; x.moveTo(0, y); x.bezierCurveTo(s * 0.3, y + 6, s * 0.6, y - 6, s, y + (Math.random() - 0.5) * 8); x.stroke(); }
    speckle(x, s, 500, 0.2);
  });
}
// tall lancet window with dark stained glass
function glassTex(seed) {
  const R = rng(seed);
  return canvasTex(256, (x, s) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, s, s);
    x.save(); x.beginPath(); x.moveTo(28, s); x.lineTo(28, s * 0.42); x.quadraticCurveTo(28, 6, s / 2, 4); x.quadraticCurveTo(s - 28, 6, s - 28, s * 0.42); x.lineTo(s - 28, s); x.closePath(); x.clip();
    const cols = ['#5c0712', '#3a0610', '#24093a', '#0c1a3c', '#41124a', '#6a3a0a', '#120a20'];
    for (let i = 0; i < 46; i++) {
      x.fillStyle = cols[Math.floor(R() * cols.length)];
      const cx = R() * s, cy = R() * s, r = 18 + R() * 40;
      x.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + R(); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); x.fill();
      x.strokeStyle = '#050304'; x.lineWidth = 4; x.stroke();
    }
    // a pale figure in the middle panel, faceless
    x.fillStyle = 'rgba(190,170,170,.35)'; x.beginPath(); x.ellipse(s / 2, s * 0.32, 16, 20, 0, 0, 7); x.fill();
    x.beginPath(); x.moveTo(s / 2 - 34, s * 0.9); x.lineTo(s / 2 - 12, s * 0.38); x.lineTo(s / 2 + 12, s * 0.38); x.lineTo(s / 2 + 34, s * 0.9); x.fill();
    x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, 0, s, s * 0.04);
    x.restore();
    x.strokeStyle = '#0a0708'; x.lineWidth = 6; x.beginPath(); x.moveTo(s / 2, 10); x.lineTo(s / 2, s); x.moveTo(28, s * 0.62); x.lineTo(s - 28, s * 0.62); x.stroke();
  }, false);
}
function slabTex() {
  return canvasTex(256, (x, s) => {
    x.fillStyle = '#3b3436'; x.fillRect(0, 0, s, s);
    speckle(x, s, 2200, 0.22); crack(x, s, 4, 0.5);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, s, 10);
  });
}

// tattered edges: drag the bottom ring of a cone down by random amounts
function ragged(geo, minY, len, jitter) {
  const p = geo.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const y = p.getY(k); if (y > minY) continue;
    p.setY(k, y - Math.random() * len);
    p.setX(k, p.getX(k) * (1 + (Math.random() - 0.5) * jitter)); p.setZ(k, p.getZ(k) * (1 + (Math.random() - 0.5) * jitter));
  }
  geo.computeVertexNormals(); return geo;
}

export function createRite(canvas, fx, hooks, ext) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
  const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.05, 120);
  camera.rotation.order = 'YXZ';
  let scene = null, M = null, run = null, active = false, paused = false, hudAcc = 0;
  const keys = new Set();

  // ---------- input ----------
  addEventListener('keydown', e => { if (active) keys.add(e.code); if (active && !paused && e.code === 'Space') { e.preventDefault(); if (M && !e.repeat) M.jumpBuf = 0.15; } });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  document.addEventListener('mousemove', e => {
    if (!active || paused || !M || document.pointerLockElement !== canvas) return;
    M.yaw -= e.movementX * 0.0022; M.pitch = Math.max(-1.3, Math.min(1.3, M.pitch - e.movementY * 0.0022));
  });
  canvas.addEventListener('click', () => { if (active && !paused && canvas.requestPointerLock) canvas.requestPointerLock(); });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas && active && !paused && run && !run.done) hooks.lost && hooks.lost(); });
  let touchX = null, touchY = null;
  canvas.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { touchX = e.clientX; touchY = e.clientY; } });
  canvas.addEventListener('pointermove', e => { if (touchX !== null && M) { M.yaw -= (e.clientX - touchX) * 0.006; M.pitch = Math.max(-1.3, Math.min(1.3, M.pitch - (e.clientY - touchY) * 0.004)); touchX = e.clientX; touchY = e.clientY; } });
  canvas.addEventListener('pointerup', () => { touchX = null; });

  // ---------- lifecycle ----------
  function start(mode, index, diffId) {
    const def = getLevel(mode, index);
    run = { mode, index, def, diff: DIFFS[diffId] || DIFFS.easy, deaths: 0, time: 0, hearts: new Set(), total: 0, done: false };
    build(); active = true; paused = false;
    canvas.style.display = 'block'; fx.style.display = 'block';
    hooks.hud(hud());
    const touch = matchMedia('(pointer: coarse)').matches;
    hooks.say(mode === 'procession'
      ? (touch ? 'Walk when they walk. Stop when they stop.' : 'Click to look. W to walk with them. Stop when they stop.')
      : (touch ? 'Climb. Do not wait for the bell.' : 'Click to look. WASD to climb, Space to jump, Shift to run.'));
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
  function build() {
    dispose();
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#020102');
    scene.add(camera);
    if (run.mode === 'procession') buildProcession(); else buildBellfry();
  }

  // ---------- shared models ----------
  function makeMourner(withCandle) {
    const group = new THREE.Group(), body = new THREE.Group();
    const robe = new THREE.MeshStandardMaterial({ color: '#221a1d', roughness: 0.85, side: THREE.DoubleSide });
    const dress = new THREE.Mesh(ragged(new THREE.ConeGeometry(0.42, 1.5, 22, 4, true), -0.6, 0.18, 0.2), robe); dress.position.y = 0.76;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.5, 14), robe); chest.position.y = 1.5;
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), robe); hood.position.y = 1.86; hood.scale.set(1, 1.25, 1.1);
    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 12), robe); peak.position.set(0, 2.1, -0.05); peak.rotation.x = -0.35;
    // the hood is empty: a black hollow with two embers deep inside
    const hollow = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), new THREE.MeshBasicMaterial({ color: '#000' })); hollow.position.set(0, 1.84, 0.215); hollow.scale.y = 1.3;
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff2a3a', fog: false, transparent: true, opacity: 0 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat), eyeR = eyeL.clone();
    eyeL.position.set(-0.045, 1.87, 0.22); eyeR.position.set(0.045, 1.87, 0.22);
    body.add(dress, chest, hood, peak, hollow, eyeL, eyeR);
    let flame = null;
    if (withCandle) {
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), new THREE.MeshStandardMaterial({ color: '#d8cfc0', roughness: 0.6 }));
      wax.position.set(0, 1.45, 0.3);
      flame = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffb060', fog: false })); flame.scale.y = 1.9; flame.position.set(0, 1.6, 0.3);
      body.add(wax, flame);
    }
    group.add(body);
    return { group, body, eyeMat, flame };
  }
  function makeBride() {
    const group = new THREE.Group();
    const black = new THREE.MeshStandardMaterial({ color: '#0a0607', roughness: 1, side: THREE.DoubleSide });
    const veilMat = new THREE.MeshStandardMaterial({ color: '#6d6468', roughness: 1, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    const dress = new THREE.Mesh(ragged(new THREE.ConeGeometry(0.62, 1.9, 28, 4, true), -0.8, 0.3, 0.25), black); dress.position.y = 0.95;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.6, 14), black); torso.position.y = 2.1;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 14), black); head.position.y = 2.5; head.scale.set(0.95, 1.2, 1);
    const veil = new THREE.Mesh(ragged(new THREE.ConeGeometry(0.5, 2.3, 30, 3, true), -0.9, 0.5, 0.4), veilMat); veil.position.y = 1.55;
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff1f33', fog: false });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat), eyeR = eyeL.clone();
    eyeL.position.set(-0.05, 2.54, 0.2); eyeR.position.set(0.05, 2.54, 0.2);
    group.add(dress, torso, head, veil, eyeL, eyeR);
    return group;
  }
  function makeSoul(x, y, z, key, th) {
    if (run.hearts.has(key)) return null;
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: th.accent2 }));
    m.position.set(x, y, z); scene.add(m);
    return { key, mesh: m, y };
  }
  function makeExitArch(col, w = 2.2, h = 3.6) {
    const group = new THREE.Group();
    const frameShape = archShape(w + 0.5, h + 0.35), hole = archShape(w, h);
    frameShape.holes.push(new THREE.Path(hole.getPoints(24)));
    const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.3, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#2a2226', roughness: 0.8 }));
    const inner = new THREE.Mesh(new THREE.ShapeGeometry(hole, 24), new THREE.MeshBasicMaterial({ map: glowTex(col), fog: false }));
    inner.position.z = 0.05;
    const uv = inner.geometry.attributes.uv, pos = inner.geometry.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (pos.getX(k) + w / 2) / w, pos.getY(k) / h);
    const light = new THREE.PointLight(col, 6, 10, 1.6); light.position.set(0, 1.6, 1);
    group.add(frame, inner, light);
    return { group, light };
  }
  function inView(x, y, z, cone = 0.62) {
    const dx = x - camera.position.x, dy = y - camera.position.y, dz = z - camera.position.z, d = Math.hypot(dx, dy, dz) || 1;
    const f = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
    return (f.x * dx + f.y * dy + f.z * dz) / d > Math.cos(cone);
  }

  // ======================================================================
  // THE PROCESSION
  // ======================================================================
  function buildProcession() {
    const def = run.def, d = run.diff, i = run.index, th = Themes.get(), R = rng(def.seed);
    const SP = [2.6, 2.3, 2.0][d.rank], AHEAD = 5, BEHIND = 3;
    const L = 34 + i * 8, altarZ = -(L + AHEAD * SP + 4), start = 10, len = start - altarZ + 6;
    scene.fog = new THREE.FogExp2('#060307', 0.038);
    scene.add(new THREE.HemisphereLight('#4a4466', '#1a070b', 1.1));
    const moon = new THREE.DirectionalLight('#6f7cb0', 0.7); moon.position.set(-6, 14, 3); scene.add(moon);
    const candle = new THREE.PointLight('#ffc28a', 2.2, 7, 1.6); candle.position.set(0.25, -0.35, -0.3); camera.add(candle);

    // floor, runner, walls, vault
    const flT = floorTex(th); flT.repeat.set(7, len / 2);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, len), new THREE.MeshStandardMaterial({ map: flT, roughness: 0.85 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, start - len / 2); scene.add(floor);
    const cT = carpetTex(); cT.repeat.set(1, len / 3);
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.7, len), new THREE.MeshStandardMaterial({ map: cT, roughness: 1 }));
    runner.rotation.x = -Math.PI / 2; runner.position.set(0, 0.01, start - len / 2); scene.add(runner);
    const wT = wallTex(th); wT.repeat.set(len / 4, 4);
    const wallMat = new THREE.MeshStandardMaterial({ map: wT, roughness: 0.95 }); wallMat.bumpMap = wT; wallMat.bumpScale = 2;
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(len, 16), wallMat);
      w.position.set(sx * 7, 8, start - len / 2); w.rotation.y = -sx * Math.PI / 2; scene.add(w);
    }
    const vault = new THREE.Mesh(new THREE.PlaneGeometry(14, len), new THREE.MeshStandardMaterial({ color: '#060405', roughness: 1 }));
    vault.rotation.x = Math.PI / 2; vault.position.set(0, 16, start - len / 2); scene.add(vault);
    const endWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), wallMat); endWall.position.set(0, 8, altarZ - 6); scene.add(endWall);
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), wallMat); backWall.position.set(0, 8, start); backWall.rotation.y = Math.PI; scene.add(backWall);

    // columns and pointed arches between them
    const colGeo = new THREE.CylinderGeometry(0.42, 0.48, 12, 16), colMat = new THREE.MeshStandardMaterial({ map: wallTex(th), roughness: 0.9 });
    const colZ = []; for (let z = start - 3; z > altarZ - 3; z -= 4) colZ.push(z);
    const cols = new THREE.InstancedMesh(colGeo, colMat, colZ.length * 2), m4 = new THREE.Matrix4();
    colZ.forEach((z, k) => { m4.makeTranslation(-3, 6, z); cols.setMatrixAt(k * 2, m4); m4.makeTranslation(3, 6, z); cols.setMatrixAt(k * 2 + 1, m4); });
    scene.add(cols);
    const archMat = new THREE.MeshStandardMaterial({ color: '#1a1416', roughness: 0.9 });
    for (const sx of [-3, 3]) for (let k = 0; k < colZ.length - 1; k++) {
      const outer = archShape(4, 3.2), inner = archShape(3.1, 2.7); outer.holes.push(new THREE.Path(inner.getPoints(20)));
      const a = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.5, bevelEnabled: false }), archMat);
      a.rotation.y = Math.PI / 2; a.position.set(sx - 0.25, 9, colZ[k] - 2); scene.add(a);
    }
    // stained glass, high on the walls, catching the moon
    const winGeo = new THREE.PlaneGeometry(2.2, 5.5);
    colZ.forEach((z, k) => {
      if (k === colZ.length - 1) return;
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(winGeo, new THREE.MeshBasicMaterial({ map: glassTex(def.seed + k * 7 + (sx > 0 ? 3 : 0)), color: '#b49aa8', fog: false }));
        w.position.set(sx * 6.95, 8.5, z - 2); w.rotation.y = -sx * Math.PI / 2; scene.add(w);
      }
    });
    // pews
    const pewMat = new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.8 });
    const seatGeo = new THREE.BoxGeometry(3.2, 0.5, 0.5), backGeo = new THREE.BoxGeometry(3.2, 1.1, 0.12);
    const pz = []; for (let z = start - 4; z > altarZ + 6; z -= 1.5) pz.push(z);
    const seats = new THREE.InstancedMesh(seatGeo, pewMat, pz.length * 2), backs = new THREE.InstancedMesh(backGeo, pewMat, pz.length * 2);
    pz.forEach((z, k) => { for (const [j, sx] of [[0, -5], [1, 5]]) { m4.makeTranslation(sx, 0.45, z); seats.setMatrixAt(k * 2 + j, m4); m4.makeTranslation(sx, 0.85, z + 0.3); backs.setMatrixAt(k * 2 + j, m4); } });
    scene.add(seats, backs);
    // candelabras by the columns: flames + a few lights that follow the player along the nave
    const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb060', fog: false }), standMat = new THREE.MeshStandardMaterial({ color: '#2a2224', roughness: 0.5, metalness: 0.6 });
    const flames = [];
    colZ.forEach((z, k) => {
      if (k % 2) return;
      for (const sx of [-2.4, 2.4]) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.12, 1.5, 8), standMat); st.position.set(sx, 0.75, z - 0.7); scene.add(st);
        for (const o of [-0.18, 0, 0.18]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), flameMat); f.scale.y = 1.8; f.position.set(sx + o, 1.62 + (o ? 0 : 0.08), z - 0.7); scene.add(f); flames.push(f); }
      }
    });
    const navLights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight('#ff9e5a', 5, 11, 1.5); scene.add(l); return l; });

    // the altar, the exit and Her, waiting
    const stepMat = new THREE.MeshStandardMaterial({ map: slabTex(), roughness: 0.9 });
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(9 - k * 1.6, 0.25, 4 - k * 0.8), stepMat); s.position.set(0, 0.125 + k * 0.25, altarZ - 2 - k * 0.4); scene.add(s); }
    const altar = new THREE.Mesh(new THREE.BoxGeometry(3, 1.1, 1.1), stepMat); altar.position.set(0, 1.3, altarZ - 3.4); scene.add(altar);
    const exit = makeExitArch(th.accent, 2.6, 4.4); exit.group.position.set(0, 0.75, altarZ - 5.8); scene.add(exit.group);
    const bride = makeBride(); bride.position.set(0, 0.75, altarZ - 4.4); scene.add(bride);

    // the line
    const line = [];
    for (let k = -BEHIND; k <= AHEAD; k++) {
      if (k === 0) continue;
      const m = makeMourner(Math.abs(k) <= 2 || k % 2 === 0);
      m.k = k; m.phase = R() * 6; m.turn = 0; scene.add(m.group);
      if (k === 1 || k === -1) { m.light = new THREE.PointLight('#ffb070', 2.6, 6, 1.6); m.light.position.set(0, 1.7, 0.4); m.group.add(m.light); }
      line.push(m);
    }
    // souls: hovering over the runner, ahead of you, to be walked into
    const souls = [];
    for (let k = 0; k < 2; k++) { const s = makeSoul(0, 1.25, -(L * (0.35 + k * 0.35)), 'p' + k, th); if (s) souls.push(s); else souls.push(null); }
    run.total = 2;

    M = {
      kind: 'procession', SP, L, altarZ, line, souls, flames, navLights, bride, exit, candle,
      px: 0, py: 0, pz: 0, ppx: 0, ppz: 0, yaw: 0, pitch: -0.05, bob: 0, stamina: 1, speed: 0,
      s: 0, cp: 0, phase: 'still', phaseT: 3.5, react: 3.5, moved: 0, stray: 0, gaze: 0, turner: null, snuff: 0, lied: false,
      v: 1.15 + i * 0.08 + d.rank * 0.08, react0: [0.6, 0.45, 0.32][d.rank],
      t: 0, dead: null, won: 0, told: {},
    };
  }

  function nextPhase() {
    const i = run.index, R = Math.random;
    if (M.phase === 'walk') {
      M.phase = 'still'; M.phaseT = 1.4 + R() * (1.6 + i * 0.25); M.react = M.react0; M.moved = 0;
      // later rites: the hum keeps going even though they stopped
      if (i >= 1 && R() < 0.3) { Sound.sfx('chant'); if (!M.told.lie) { M.told.lie = true; setTimeout(() => hooks.say('Watch them, not the hum.'), 600); } }
      if (i >= 2 && R() < 0.55) { M.phaseT = Math.max(M.phaseT, 3.4); M.turner = { m: M.line.find(m => m.k === 1), t: 0, k: 0 }; }
    } else {
      M.phase = 'walk'; M.phaseT = 2.2 + R() * (2.4 - i * 0.2);
      if (!(i >= 1 && R() < 0.3)) Sound.sfx('chant');
      if (i >= 3 && R() < 0.4 && M.snuff <= 0) { M.snuff = 3.2; Sound.sfx('gust'); hooks.say(pick(['Who blew out the candles?', 'Keep walking. Count their steps.', 'In the dark, she is closer.'])); }
    }
  }
  function procTick(dt) {
    const i = run.index;
    // the line moves only in walk phases, and eases in/out
    M.phaseT -= dt; if (M.phaseT <= 0 && M.s < M.L) nextPhase();
    const want = M.phase === 'walk' && M.s < M.L ? M.v : 0;
    M.lineV = (M.lineV || 0) + (want - (M.lineV || 0)) * Math.min(1, dt * 6);
    M.s = Math.min(M.L, M.s + M.lineV * dt);
    if (M.s >= M.L * 0.5 && M.cp === 0) { M.cp = M.L * 0.5; hooks.say(pick(['Halfway to her.', 'She can see you now.', 'Halfway. The doors behind you are locked.'])); }

    // place the mourners
    for (const m of M.line) {
      const z = -(M.s + m.k * M.SP), sway = M.lineV > 0.2 ? Math.sin(M.t * 4 + m.phase) : 0;
      m.group.position.set(Math.sin(M.t * 0.7 + m.phase) * 0.06, Math.abs(sway) * 0.03, z);
      m.body.rotation.z = sway * 0.03;
      const tr = M.turner && M.turner.m === m ? M.turner.k : 0;
      m.group.rotation.y = Math.PI * (1 - tr);
      m.eyeMat.opacity = tr;
      if (m.flame) m.flame.visible = M.snuff <= 0;
      if (m.light) m.light.intensity = M.snuff > 0 ? 0 : 2.6 + Math.sin(M.t * 13 + m.phase) * 0.3;
    }
    // candles along the nave: lights follow you, all snuffed for a moment in later rites
    if (M.snuff > 0) M.snuff -= dt;
    const lit = M.snuff <= 0;
    for (const f of M.flames) f.visible = lit;
    M.navLights.forEach((l, k) => { const z = Math.round((M.pz - 4 - (k >> 1) * 8) / 8) * 8 - 0.7; l.position.set(k % 2 ? 2.4 : -2.4, 1.8, z); l.intensity = lit ? 5 + Math.sin(M.t * 11 + k) * 0.4 : 0; });
    M.candle.intensity = (lit ? 2.2 : 0.9) * (0.92 + Math.sin(M.t * 17) * 0.08);

    // the rules
    const slot = -M.s, d = slot - M.pz; // d > 0: you are ahead of your place
    const lim = M.SP - 0.6;
    if (d > lim) return die('bump');
    if (d < -lim) return die('trampled');
    if (d < -lim * 0.6 && !M.told.lag) { M.told.lag = true; hooks.say('Keep up. The one behind you will not stop.'); }
    if (Math.abs(M.px) > 0.7) { M.stray += dt; if (M.stray > 0.15 && !M.told.stray) { M.told.stray = true; hooks.say('Back in line.'); } if (M.stray > 0.9) return die('strayed'); } else M.stray = 0;
    if (M.phase === 'still') {
      M.react -= dt;
      if (M.react <= 0 && M.speed > 0.35) { M.moved += dt; if (M.moved > 0.22) return die('procession'); }
    }
    // the one who turns around: do not look at it
    const T = M.turner;
    if (T) {
      T.t += dt;
      T.k = T.t < 0.8 ? T.t / 0.8 : T.t < 2.6 ? 1 : Math.max(0, 1 - (T.t - 2.6) / 0.8);
      if (T.t > 0.3 && !M.told.turn) { M.told.turn = true; Sound.sfx('whisper'); hooks.say('Do not look at its face.'); }
      const g = T.m.group.position;
      if (T.k > 0.6 && inView(g.x, 1.86, g.z, 0.38)) { M.gaze += dt; if (M.gaze > 0.45) return die('gaze'); } else M.gaze = Math.max(0, M.gaze - dt);
      if (T.t > 3.4) M.turner = null;
    }
    // she waits at the altar; on the last rite she turns her head to follow you
    M.bride.rotation.y = i >= 4 ? Math.sin(M.t * 0.4) * 0.35 : 0;
    M.exit.light.intensity = 5 + Math.sin(M.t * 3);
    soulsTick();
    if (M.s >= M.L && M.lineV < 0.05) win();
  }
  function procMove(dt) {
    const k = c => keys.has(c);
    let fwd = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
    const str = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0);
    let turn = (k('ArrowLeft') ? 1 : 0) - (k('ArrowRight') ? 1 : 0);
    if (keys.size === 0) { if (ext.jump) fwd = 1; turn = (ext.left ? 1 : 0) - (ext.right ? 1 : 0); }
    M.yaw += turn * 2.2 * dt;
    const sp = 2.0, sn = Math.sin(M.yaw), cs = Math.cos(M.yaw);
    let vx = (-sn * fwd + cs * str), vz = (-cs * fwd - sn * str);
    const len = Math.hypot(vx, vz); if (len > 1) { vx /= len; vz /= len; }
    M.ppx = M.px; M.ppz = M.pz;
    M.px = Math.max(-2.3, Math.min(2.3, M.px + vx * sp * dt)); M.pz = Math.min(8, M.pz + vz * sp * dt);
    const v = Math.hypot(M.px - M.ppx, M.pz - M.ppz) / dt;
    M.speed += (v - M.speed) * Math.min(1, dt * 12);
    M.bob += (len > 0.1 ? sp * 2.2 : 0) * dt;
    M.stepT = (M.stepT || 0) - (len > 0.1 ? dt : 0);
    if (len > 0.1 && M.stepT <= 0) { M.stepT = 0.5; Sound.sfx('land'); }
  }

  // ======================================================================
  // THE BELLFRY
  // ======================================================================
  const RI = 1.0, RO = 3.5, PER = 18, DT = Math.PI * 2 / PER, RISE = 0.21;
  function buildBellfry() {
    const def = run.def, d = run.diff, i = run.index, th = Themes.get(), R = rng(def.seed);
    const N = 54 + i * 14, top = N * RISE, H = top + 9;
    scene.fog = new THREE.FogExp2('#040205', 0.07);
    scene.add(new THREE.HemisphereLight('#3c3a58', '#140406', 0.38));
    const lantern = new THREE.PointLight('#ffd2a8', 6, 11, 1.5); lantern.position.set(0.25, -0.2, 0); camera.add(lantern);

    // the tower
    const wT = wallTex(th); wT.repeat.set(10, H / 3);
    const wallMat = new THREE.MeshStandardMaterial({ map: wT, roughness: 0.95, side: THREE.BackSide }); wallMat.bumpMap = wT; wallMat.bumpScale = 2;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(RO, RO, H + 12, 48, 1, true), wallMat); wall.position.y = H / 2 - 6; scene.add(wall);
    const pT = wallTex(th); pT.repeat.set(3, H / 3);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, H + 12, 24), new THREE.MeshStandardMaterial({ map: pT, roughness: 0.95 })); pillar.position.y = H / 2 - 6; scene.add(pillar);
    // arrow slits with moonlight every half turn
    const slitMat = new THREE.MeshBasicMaterial({ color: '#56618a', fog: false });
    for (let k = 4; k < N; k += PER / 2) {
      const a = (k + 0.5) * DT, y = k * RISE + 1.6;
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1.1), slitMat);
      s.position.set(Math.cos(a) * (RO - 0.02), y, Math.sin(a) * (RO - 0.02)); s.lookAt(0, y, 0); scene.add(s);
      const l = new THREE.PointLight('#6d7aa8', 1.4, 5, 2); l.position.set(Math.cos(a) * (RO - 0.6), y, Math.sin(a) * (RO - 0.6)); scene.add(l);
    }
    // the abyss under the stair glows faintly red
    const abyss = new THREE.PointLight('#a0101c', 6, 16, 1.4); scene.add(abyss);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(RO, 40), new THREE.MeshBasicMaterial({ color: '#1a0204' })); pit.rotation.x = -Math.PI / 2; pit.position.y = -6; scene.add(pit);

    // gaps: missing steps, never near the start or two in a row too early
    const gaps = new Set(), gapN = i === 0 ? 2 : 2 + i * 2;
    for (let k = 0; k < gapN; k++) {
      const at = 12 + Math.floor(R() * (N - 20)); if ([...gaps].some(g => Math.abs(g - at) < 5)) continue;
      gaps.add(at); if (i >= 3 && R() < 0.4) gaps.add(at + 1);
    }
    // pendulums (not over a gap) and gargoyles (each followed by a gap a few steps on)
    const pends = [], pendN = 2 + Math.floor(i * 1.5);
    for (let k = 0; k < pendN; k++) {
      const at = 10 + Math.floor((k + 0.5 + (R() - 0.5) * 0.5) * (N - 14) / pendN);
      if (gaps.has(at) || pends.some(p => Math.abs(p.k - at) < 4)) continue;
      pends.push({ k: at, w: [1.5, 1.8, 2.1][d.rank] + R() * 0.4 + i * 0.08, ph: R() * 6 });
    }
    const gargs = [];
    if (i >= 2) for (let k = 0; k < i - 1; k++) {
      const at = 18 + Math.floor((k + 0.6) * (N - 26) / (i - 1));
      gargs.push({ k: at, done: false });
      const g = at + 3 + Math.floor(R() * 2); if (g < N - 2) gaps.add(g);
    }

    // the steps: one wedge, instanced
    const shape = new THREE.Shape();
    const a1 = DT * 1.03;
    shape.moveTo(RI, 0); shape.lineTo(RO, 0);
    for (let k = 1; k <= 8; k++) shape.lineTo(Math.cos(a1 * k / 8) * RO, Math.sin(a1 * k / 8) * RO);
    for (let k = 8; k >= 0; k--) shape.lineTo(Math.cos(a1 * k / 8) * RI, Math.sin(a1 * k / 8) * RI);
    const wedge = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: false }); wedge.rotateX(Math.PI / 2);
    const sT = slabTex(); sT.repeat.set(0.5, 0.5);
    const stepMat = new THREE.MeshStandardMaterial({ map: sT, roughness: 0.9 });
    const steps = new THREE.InstancedMesh(wedge, stepMat, N + 1); scene.add(steps);
    const S = [];
    for (let k = 0; k <= N; k++) S.push({ k, gone: gaps.has(k), fall: 0, vy: 0, rx: 0 });
    // the landing at the top: a full stone floor, the exit and the bell
    const landing = new THREE.Mesh(new THREE.RingGeometry(RI, RO, 40), new THREE.MeshStandardMaterial({ map: sT, roughness: 0.9, side: THREE.DoubleSide }));
    landing.rotation.x = -Math.PI / 2; landing.position.y = top + RISE; scene.add(landing);
    const exit = makeExitArch(th.accent, 1.4, 2.4);
    const ea = (N + PER * 0.5) * DT; exit.group.position.set(Math.cos(ea) * (RO - 0.25), top + RISE, Math.sin(ea) * (RO - 0.25)); exit.group.lookAt(0, top + RISE, 0); scene.add(exit.group);
    const bellMat = new THREE.MeshStandardMaterial({ color: '#4a3a24', roughness: 0.45, metalness: 0.85 });
    const prof = []; for (let k = 0; k <= 16; k++) { const t = k / 16; prof.push(new THREE.Vector2(0.25 + Math.pow(t, 2.2) * 1.25 + (t > 0.92 ? 0.12 : 0), 2.2 - t * 2.2)); }
    const bellPivot = new THREE.Group(); bellPivot.position.set(0, top + 6.2, 0); scene.add(bellPivot);
    const bell = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), bellMat); bell.material.side = THREE.DoubleSide; bell.position.y = -2.4; bellPivot.add(bell);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(RO * 2, 0.4, 0.4), new THREE.MeshStandardMaterial({ map: woodTex() })); beam.position.y = top + 6.4; scene.add(beam);

    // pendulum blades: pivot above the stair, swinging across it from the pillar to the wall
    const rodMat = new THREE.MeshStandardMaterial({ color: '#2a2526', metalness: 0.7, roughness: 0.4 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: '#8d8a90', metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide });
    const cres = new THREE.Shape(); cres.absarc(0, 0, 0.9, Math.PI * 1.08, Math.PI * 1.92, false); cres.absarc(0, 0.32, 0.75, Math.PI * 1.88, Math.PI * 1.12, true);
    const bladeGeo = new THREE.ExtrudeGeometry(cres, { depth: 0.03, bevelEnabled: false });
    const PL = 3.0, rMid = (RI + RO) / 2;
    for (const p of pends) {
      const a = (p.k + 0.5) * DT, y = p.k * RISE + PL + 0.7;
      const piv = new THREE.Group(); piv.position.set(Math.cos(a) * rMid, y, Math.sin(a) * rMid); piv.rotation.y = -a; scene.add(piv);
      const arm = new THREE.Group(); piv.add(arm);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, PL, 6), rodMat); rod.position.y = -PL / 2; arm.add(rod);
      const blade = new THREE.Mesh(bladeGeo, bladeMat); blade.position.set(0, -PL + 0.55, -0.015); arm.add(blade);
      Object.assign(p, { a, y, piv, arm, phi: 0, lastS: 0 });
    }
    // gargoyles on the wall, facing in
    const gMat = new THREE.MeshStandardMaterial({ color: '#2c2729', roughness: 0.95 });
    for (const g of gargs) {
      const a = (g.k + 0.5) * DT, y = g.k * RISE + 2.4;
      const grp = new THREE.Group(); grp.position.set(Math.cos(a) * (RO - 0.35), y, Math.sin(a) * (RO - 0.35)); grp.lookAt(0, y, 0);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.55), gMat);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 6), gMat); snout.rotation.x = Math.PI / 2; snout.position.z = 0.45;
      const hornG = new THREE.ConeGeometry(0.06, 0.4, 6), h1 = new THREE.Mesh(hornG, gMat), h2 = h1.clone(); h1.position.set(-0.18, 0.35, -0.05); h2.position.set(0.18, 0.35, -0.05); h1.rotation.z = 0.4; h2.rotation.z = -0.4;
      const eye = new THREE.MeshBasicMaterial({ color: '#ff2a3a', fog: false }), e1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eye), e2 = e1.clone();
      e1.position.set(-0.12, 0.08, 0.28); e2.position.set(0.12, 0.08, 0.28);
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 3), gMat), wing2 = wing.clone(); wing.position.set(-0.45, -0.1, -0.2); wing2.position.set(0.45, -0.1, -0.2); wing.rotation.z = 1.2; wing2.rotation.z = -1.2;
      grp.add(head, snout, h1, h2, e1, e2, wing, wing2); scene.add(grp);
      g.eye = eye;
    }
    // souls on the outer edge of the stair
    const souls = [];
    for (let k = 0; k < 2; k++) {
      let at = Math.floor(N * (0.3 + k * 0.4)); while (gaps.has(at)) at++;
      const a = (at + 0.5) * DT;
      souls.push(makeSoul(Math.cos(a) * (RO - 0.5), at * RISE + 1.0, Math.sin(a) * (RO - 0.5), 'b' + k, th));
    }
    run.total = 2;

    const th0 = DT * 0.5;
    M = {
      kind: 'bellfry', N, top, S, steps, gaps, pends, gargs, souls, exit, bellPivot, abyss, lantern, wedgeM: new THREE.Matrix4(),
      px: Math.cos(th0) * 2.25, pz: Math.sin(th0) * 2.25, py: 0, vy: 0, ground: true, th: th0, yaw: Math.PI - th0 - 0.25, pitch: -0.12, bob: 0, stamina: 1,
      cut: -1, cp: 0, tollT: 7, toll: [10, 8, 6.5][d.rank] - i * 0.4, tollAdv: [3, 4, 6][d.rank] + i, tollLag: [14, 11, 9][d.rank],
      blow: 0, swing: 0, shake: 0, jumpBuf: 0,
      t: 0, dead: null, won: 0, told: {},
    };
    for (let k = 0; k <= N; k++) placeStep(k);
    steps.instanceMatrix.needsUpdate = true;
  }
  function placeStep(k) {
    const s = M.S[k], m = M.wedgeM, q = new THREE.Quaternion(), e = new THREE.Euler(s.rx, -k * DT, s.rx * 0.6, 'YXZ');
    if (s.gone && s.fall <= 0) { m.makeScale(0, 0, 0); M.steps.setMatrixAt(k, m); return; }
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(0, k * RISE - s.fall, 0), q, new THREE.Vector3(1, 1, 1));
    M.steps.setMatrixAt(k, m);
  }
  const stepAt = th => Math.floor(th / DT);
  const groundAt = k => (k > M.N ? M.top + RISE : k < 0 || M.S[k].gone || k <= M.cut ? null : k * RISE);
  function bellMove(dt) {
    const k = c => keys.has(c);
    let fwd = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
    const str = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0);
    let turn = (k('ArrowLeft') ? 1 : 0) - (k('ArrowRight') ? 1 : 0);
    // a tap can start and end between two frames, so a press is remembered for a moment
    M.jumpBuf = Math.max(0, (M.jumpBuf || 0) - dt);
    if (keys.size === 0) { if (ext.jump) { fwd = 1; } turn = (ext.left ? 1 : 0) - (ext.right ? 1 : 0); }
    M.yaw += turn * 2.4 * dt;
    const running = (k('ShiftLeft') || k('ShiftRight')) && fwd > 0 && M.stamina > 0.05;
    M.stamina = Math.max(0, Math.min(1, M.stamina + (running ? -0.3 : 0.16) * dt));
    const sp = running ? 4.6 : 3.0, sn = Math.sin(M.yaw), cs = Math.cos(M.yaw);
    let vx = (-sn * fwd + cs * str), vz = (-cs * fwd - sn * str);
    const len = Math.hypot(vx, vz); if (len > 1) { vx /= len; vz /= len; }
    // move, keep between the pillar and the wall, track the unwrapped angle
    const ox = M.px, oz = M.pz, oth = M.th;
    let nx = M.px + vx * sp * dt, nz = M.pz + vz * sp * dt;
    let r = Math.hypot(nx, nz); const cr = Math.max(RI + RAD, Math.min(RO - RAD, r)); nx *= cr / r; nz *= cr / r;
    let da = Math.atan2(nz, nx) - Math.atan2(M.pz, M.px); if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
    const nth = M.th + da;
    // a step too high to walk onto is a wall
    const g = groundAt(stepAt(nth));
    if (g !== null && g > M.py + 0.35 && stepAt(nth) <= M.N) { nx = ox; nz = oz; } else { M.px = nx; M.pz = nz; M.th = nth; }
    if (M.th < DT * 0.05) { M.th = DT * 0.05; const rr = Math.hypot(M.px, M.pz); M.px = Math.cos(M.th) * rr; M.pz = Math.sin(M.th) * rr; }
    // gravity, landing, jumping
    const gk = groundAt(stepAt(M.th));
    if (M.ground) {
      if (gk === null || gk < M.py - 0.3) { M.ground = false; M.vy = 0; }
      else M.py += (gk - M.py) * Math.min(1, dt * 18);
      if (M.jumpBuf > 0 && M.ground) { M.ground = false; M.vy = 4.6; M.jumpBuf = 0; Sound.sfx('jump'); }
    } else {
      M.vy -= 14 * dt; M.py += M.vy * dt;
      if (gk !== null && M.vy <= 0 && M.py <= gk && M.py > gk - 0.45) { M.py = gk; M.ground = true; M.vy = 0; Sound.sfx('land'); }
    }
    if (M.py < (M.cut + 1) * RISE - 3.5 || M.py < Math.min(stepAt(M.th), M.N + 1) * RISE - 4) return die('fall');
    M.bob += (len > 0.1 && M.ground ? sp * 2.2 : 0) * dt;
    M.stepT = (M.stepT || 0) - (len > 0.1 && M.ground ? dt * (running ? 1.6 : 1) : 0);
    if (len > 0.1 && M.ground && M.stepT <= 0) { M.stepT = 0.4; Sound.sfx('land'); }
    M.ox = ox; M.oth = oth;
  }
  function bellTick(dt) {
    const i = run.index, me = stepAt(M.th);
    // checkpoints every two full turns
    if (me >= M.cp + PER * 2 && me < M.N - 4 && M.ground) { M.cp = Math.floor(me / PER) * PER; hooks.say(pick(['Two turns closer to the bell.', 'The stone here still holds. For now.', 'Higher.'])); }
    // the toll: the stair below you breaks away
    M.tollT -= dt;
    if (M.tollT <= 1.2 && !M.warned) { M.warned = true; M.swing = 1; }
    if (M.tollT <= 0) {
      M.tollT = M.toll; M.warned = false; Sound.sfx('toll'); M.shake = 0.5;
      const to = Math.max(M.cut + M.tollAdv, me - M.tollLag);
      for (let k = Math.max(0, M.cut + 1); k <= Math.min(to, M.N); k++) if (!M.S[k].gone) { M.S[k].gone = true; M.S[k].fall = 0.001; M.S[k].vy = 0; }
      M.cut = Math.min(to, M.N);
      if (!M.told.toll) { M.told.toll = true; hooks.say('Every toll takes the stair behind you.'); }
      else if (to >= me - 3) hooks.say(pick(['Run.', 'It is right under you.', 'Faster.']));
    }
    // falling stones
    let moved = false;
    for (const s of M.S) if (s.fall > 0 && s.fall < 30) { s.vy += 12 * dt; s.fall += s.vy * dt; s.rx += dt * 0.8; placeStep(s.k); moved = true; if (s.fall >= 30) { s.fall = 0; placeStep(s.k); } }
    if (moved) M.steps.instanceMatrix.needsUpdate = true;
    if (M.cut >= me && M.ground && me <= M.N) { M.ground = false; M.vy = 0; Sound.sfx('crumble'); }
    M.abyss.position.set(0, Math.max(-4, (M.cut + 1) * RISE - 3), 0);
    // the bell swings before it tolls
    M.swing = Math.max(0, M.swing - dt * 0.35);
    M.bellPivot.rotation.z = Math.sin(M.t * 3.2) * 0.32 * M.swing;
    // pendulums
    for (const p of M.pends) {
      p.phi = Math.sin(M.t * p.w + p.ph) * 0.56;
      p.arm.rotation.z = p.phi;
      const rTip = (RI + RO) / 2 + Math.sin(p.phi) * 3.0 * 0.85;
      const rp = Math.hypot(M.px, M.pz), dth = Math.abs(M.th - p.a) * rp;
      if (dth < 0.6 && Math.abs(p.phi) < 0.08 && M.t - p.lastS > 0.4 && Math.abs(M.th - p.a) < DT * 4) { p.lastS = M.t; Sound.sfx('shing'); }
      if (dth < 0.32 && Math.abs(rp - rTip) < 0.7 && M.py + 1.7 > p.y - 3.0 + 0.1) return die('pendulum');
    }
    // gargoyles: a breath of cold air and your lantern is out
    for (const g of M.gargs) {
      const near = me >= g.k - 2 && me <= g.k + 1;
      g.eye.color.set(me >= g.k - 6 && me < g.k + 2 ? (Math.sin(M.t * 12) > 0 ? '#ff2a3a' : '#5a0a10') : '#3a0a10');
      if (!g.done && near) { g.done = true; M.blow = [2.2, 2.8, 3.4][run.diff.rank]; Sound.sfx('gust'); hooks.say(pick(['It breathed on you.', 'Your lantern? Gone.', 'Climb blind.'])); }
    }
    if (M.blow > 0) M.blow -= dt;
    const flicker = 0.9 + 0.1 * Math.sin(M.t * 13) * Math.sin(M.t * 7.3);
    M.lantern.intensity = M.blow > 0 ? (M.blow < 0.4 ? flicker * 6 * (1 - M.blow / 0.4) : 0.05) : 6 * flicker;
    M.exit.light.intensity = 5 + Math.sin(M.t * 3);
    soulsTick();
    if (me > M.N && M.ground && Math.hypot(M.exit.group.position.x - M.px, M.exit.group.position.z - M.pz) < 1.3) win();
    if (me > M.N && !M.told.top) { M.told.top = true; hooks.say('The door. Across the landing.'); }
    if (M.shake > 0) M.shake -= dt;
  }

  // ---------- shared ----------
  function soulsTick() {
    for (const s of M.souls) {
      if (!s || s.taken) continue;
      s.mesh.rotation.y += 0.03; s.mesh.position.y = s.y + Math.sin(M.t * 2 + s.mesh.position.x) * 0.06;
      const dy = M.kind === 'bellfry' ? Math.abs(s.mesh.position.y - (M.py + 1.0)) : 0;
      if (Math.hypot(s.mesh.position.x - M.px, s.mesh.position.z - M.pz) < 0.7 && dy < 1) {
        s.taken = true; s.mesh.visible = false; run.hearts.add(s.key); Sound.sfx('heart'); hooks.hud(hud());
      }
    }
  }
  function update(dt) {
    if (!active || paused || !M || run.done) return;
    dt = Math.min(dt, 1 / 30);
    M.t += dt;
    if (M.dead) return dying(dt);
    if (M.won) { M.won -= dt; fx.style.background = `rgba(0,0,0,${1 - M.won / 1.2})`; fx.style.opacity = 1; if (M.won <= 0) finish(); return; }
    run.time += dt;
    if (M.kind === 'procession') { procMove(dt); procTick(dt); } else { bellMove(dt); if (!M.dead) bellTick(dt); }
    if (M.dead || M.won) return;
    fx.style.opacity = 1;
    const red = M.kind === 'procession' ? Math.min(1, M.moved * 3 + M.stray * 0.6 + M.gaze * 1.5) : M.blow > 0 ? 0.25 : 0;
    fx.style.background = `radial-gradient(ellipse at center, rgba(0,0,0,0) ${45 - red * 15}%, rgba(${Math.round(60 * red)},0,4,${0.75 + red * 0.15}) 100%)`;
    hudAcc += dt; if (hudAcc > 0.1) { hudAcc = 0; hooks.hud(hud()); }
  }
  function die(cause) {
    if (M.dead) return;
    M.dead = { t: 1.2, cause }; run.deaths++;
    if (cause === 'procession' || cause === 'gaze') { Sound.sfx('stinger'); for (const m of M.line || []) m.turnAll = true; }
    else Sound.sfx('die');
    hooks.death(run.deaths, cause, { mode: run.mode }); hooks.hud(hud());
  }
  function dying(dt) {
    const D = M.dead; D.t -= dt;
    const k = 1 - D.t / 1.2;
    fx.style.opacity = 1;
    fx.style.background = `radial-gradient(ellipse at center, rgba(120,0,12,${0.2 + k * 0.5}) 20%, rgba(10,0,2,${0.6 + k * 0.4}) 100%)`;
    if (M.kind === 'procession' && M.line) for (const m of M.line) if (m.turnAll) { m.group.rotation.y += (0 - m.group.rotation.y) * Math.min(1, dt * 6); m.eyeMat.opacity = Math.min(1, k * 2); }
    if (M.kind === 'bellfry' && D.cause === 'fall') { M.vy -= 14 * dt; M.py += M.vy * dt; }
    if (D.t <= 0) respawn();
  }
  function respawn() {
    const cause = M.dead && M.dead.cause;
    M.dead = null;
    if (M.kind === 'procession') {
      M.s = M.cp; M.px = 0; M.pz = -M.cp; M.ppx = 0; M.ppz = M.pz; M.yaw = 0; M.pitch = -0.05; M.speed = 0; M.lineV = 0;
      M.phase = 'still'; M.phaseT = 2.2; M.react = 2.2; M.moved = 0; M.stray = 0; M.gaze = 0; M.turner = null; M.snuff = 0;
      for (const m of M.line) { m.turnAll = false; m.eyeMat.opacity = 0; }
    } else {
      const k0 = M.cp, a = (k0 + 0.5) * DT;
      M.th = a; M.px = Math.cos(a) * 2.25; M.pz = Math.sin(a) * 2.25; M.py = k0 * RISE; M.vy = 0; M.ground = true;
      M.yaw = Math.PI - a - 0.25; M.pitch = -0.12; M.blow = 0; M.stamina = 1; M.tollT = M.toll + 2; M.warned = false;
      // the stair above the checkpoint is whole again (the gaps stay)
      M.cut = k0 - 6;
      for (const s of M.S) { const g = M.gaps.has(s.k); if (s.k > M.cut && (s.gone !== g || s.fall)) { s.gone = g; s.fall = 0; s.vy = 0; s.rx = 0; placeStep(s.k); } }
      M.steps.instanceMatrix.needsUpdate = true;
      for (const g of M.gargs) if (g.k > k0) g.done = false;
    }
    hooks.hud(hud());
    if (cause && Math.random() < 0.5) hooks.say(M.kind === 'procession' ? pick(['Again. From the back of the line.', 'They have already forgotten you.']) : pick(['The bell is patient.', 'Climb.']));
  }
  function win() { if (M.won) return; M.won = 1.2; Sound.sfx('win'); if (M.kind === 'bellfry') Sound.sfx('toll'); hooks.say(M.kind === 'procession' ? pick(['Now you belong to her.', 'She takes your hand. It is cold.']) : pick(['You rang it. She heard.', 'The top. Nothing waits here but her.'])); }
  function finish() {
    run.done = true;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    const def = run.def;
    hooks.win({ path: null, mode: run.mode, index: run.index, id: run.mode + '-' + run.index, time: run.time, deaths: run.deaths, hearts: run.hearts.size, total: run.total, diff: run.diff.id, name: def.name, label: def.label });
  }
  function hud() { return run && { name: `${run.def.label} · ${run.def.name}`, deaths: run.deaths, time: run.time, hearts: run.hearts.size, total: run.total, mood: false, stamina: M && M.kind === 'bellfry' ? M.stamina : undefined }; }

  // ---------- render ----------
  function render() {
    if (!active || !M || !scene) return;
    const bobY = Math.sin(M.bob) * 0.04, bobX = Math.cos(M.bob * 0.5) * 0.025;
    const sh = M.shake > 0 ? M.shake * 0.08 : 0;
    camera.position.set(M.px + bobX * Math.cos(M.yaw) + (Math.random() - 0.5) * sh, M.py + EYE + bobY + (Math.random() - 0.5) * sh, M.pz - bobX * Math.sin(M.yaw));
    const roll = M.dead && M.dead.cause === 'fall' ? Math.min(0.7, (1.2 - M.dead.t) * 0.8) : 0;
    camera.rotation.set(M.pitch, M.yaw, roll);
    renderer.render(scene, camera);
  }
  function resize(w, h, dpr) {
    renderer.setPixelRatio(Math.min(dpr, 1.5)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  return {
    start, stop, restart, update, render, resize, pause, hooks,
    get active() { return active; }, get paused() { return paused; }, get run() { return run; }, get _M() { return M; },
  };
}
