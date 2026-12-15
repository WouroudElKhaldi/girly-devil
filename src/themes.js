// Realms: dark gothic mood, drawn simply. Flat sky gradient, one moon, two flat silhouette layers.
export const Themes = (() => {
  const list = [
    { id: 'crimson', name: 'Blood Moon', unlock: 0, sky: ['#0a0306', '#4a0c14'], moon: '#ff6a4a', far: ['cathedral', '#1d070c'], mid: ['graves', '#0b0305'],
      tile: '#2c2226', top: '#7d0c16', spike: '#b9b2b6', door: '#ff5466', accent: '#d0142f', accent2: '#ff5466' },
    { id: 'hex', name: 'Violet Hex', unlock: 0, sky: ['#06020d', '#3a1561'], moon: '#efe4ff', far: ['cathedral', '#170a2a'], mid: ['trees', '#08030f'],
      tile: '#2a2338', top: '#7c4dff', spike: '#c9c2e0', door: '#c08bff', accent: '#8b3dff', accent2: '#c08bff' },
    { id: 'crypt', name: 'Bone Crypt', unlock: 5, sky: ['#050403', '#2a1f17'], moon: null, far: ['arches', '#18120e'], mid: ['chains', '#0a0806'],
      tile: '#3a332d', top: '#b8a27a', spike: '#e6dcc6', door: '#f3c76b', accent: '#d9a441', accent2: '#f3c76b' },
    { id: 'hollow', name: 'Hollow Woods', unlock: 10, sky: ['#020604', '#1d3324'], moon: '#e3f5dc', far: ['forest', '#0c1810'], mid: ['trees', '#040a06'],
      tile: '#2b302b', top: '#3f7a2c', spike: '#c5ccc2', door: '#9cf0b8', accent: '#3fd17a', accent2: '#9cf0b8' },
    { id: 'drowned', name: 'The Drowned', unlock: 20, sky: ['#010508', '#0b3a44'], moon: '#d6f5f5', far: ['arches', '#05181d'], mid: ['spires', '#020b0e'],
      tile: '#202b2f', top: '#2a8a86', spike: '#bdd3d6', door: '#7ff0ea', accent: '#21b5b5', accent2: '#7ff0ea' },
    { id: 'inferno', name: 'Ninth Circle', unlock: 30, sky: ['#0a0101', '#7a1606'], moon: null, far: ['rocks', '#1e0503'], mid: ['spires', '#090101'],
      tile: '#2b1b17', top: '#ff5a1f', spike: '#d0b3a8', door: '#ffae42', accent: '#ff4a12', accent2: '#ffae42' },
    { id: 'asylum', name: 'Ward 13', unlock: 40, sky: ['#050606', '#262c2e'], moon: '#d5dedc', far: ['cathedral', '#0f1213'], mid: ['trees', '#050606'],
      tile: '#33383a', top: '#6b7a5c', spike: '#c2b3a6', door: '#d7f59a', accent: '#9fd356', accent2: '#d7f59a' },
    { id: 'frost', name: 'Frozen Tomb', unlock: 50, sky: ['#02030a', '#1d3355'], moon: '#f1f7ff', far: ['peaks', '#0c162a'], mid: ['trees', '#050913'],
      tile: '#2b3542', top: '#cfe6ff', spike: '#eef7ff', door: '#cfe6ff', accent: '#6fb1ff', accent2: '#cfe6ff' },
    { id: 'court', name: 'The Hollow Court', unlock: 60, sky: ['#07060c', '#33243d'], moon: '#c8b8a2', far: ['ballroom', '#181221'], mid: ['curtains', '#0a0710'],
      tile: '#2a2433', top: '#a58aae', spike: '#c8b8a2', door: '#e6cfee', accent: '#a0244a', accent2: '#d7b8e0' },
    { id: 'reliquary', name: 'The Iron Reliquary', unlock: 75, sky: ['#07090b', '#2a3238'], moon: null, far: ['gears', '#14191c'], mid: ['pipes', '#080b0d'],
      tile: '#343b40', top: '#8b2e34', spike: '#b58a58', door: '#ffb070', accent: '#b0303a', accent2: '#e0a868' },
    { id: 'unwritten', name: 'The Unwritten', unlock: 90, sky: ['#050509', '#1c1a33'], moon: '#d0a7b4', eclipse: true, far: ['fragments', '#121126'], mid: ['stairs', '#07060f'],
      tile: '#25233a', top: '#75608f', spike: '#d0a7b4', door: '#f0c8d6', accent: '#9a6fbf', accent2: '#f0c8d6' },
  ];
  // each realm has its own drifting particles
  const FX = { crimson: 'ash', hex: 'runes', crypt: 'bone', hollow: 'spores', drowned: 'bubbles', inferno: 'sparks', asylum: 'dust', frost: 'ice', court: 'dust', reliquary: 'sparks', unwritten: 'ink' };
  for (const t of list) Object.assign(t, { ink: '#f3e9ea', bg: t.sky[1], solid: t.tile, parts: [t.top, t.door, t.tile], fx: FX[t.id] });
  const ALIAS = { candy: 'crimson', pastel: 'hex', purple: 'hex', violet: 'hex', goth: 'crypt', mermaid: 'drowned', neon: 'hex', matcha: 'hollow', winter: 'frost' };
  const PW = 1920, LH = 544;
  let cur = list[0], layers = null;
  const get = id => list.find(t => t.id === id) || list.find(t => t.id === ALIAS[id]) || list[0];
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hsh = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

  function set(id) {
    const t = get(id); if (t !== cur || !layers) { cur = t; layers = build(t); }
    const r = document.documentElement.style;
    r.setProperty('--accent', cur.accent); r.setProperty('--accent2', cur.accent2); r.setProperty('--ink', cur.ink); r.setProperty('--glow', cur.accent + '55'); r.setProperty('--bgflat', cur.sky[1]);
  }

  // ---------- flat silhouettes (rendered once per realm) ----------
  function hill(g, base, amp, r) { g.beginPath(); g.moveTo(0, LH); const p = r() * 6; for (let x = 0; x <= PW; x += 24) g.lineTo(x, base + Math.sin(x / PW * Math.PI * 6 + p) * amp); g.lineTo(PW, LH); g.fill(); }
  function spire(g, x, base, w, h, r) { g.fillRect(x, base - h, w, h); g.beginPath(); g.moveTo(x - 2, base - h); g.lineTo(x + w / 2, base - h - w * (1.8 + r())); g.lineTo(x + w + 2, base - h); g.fill(); }
  const FAR = {
    cathedral(g, r) {
      const base = LH - 120; let x = -20;
      while (x < PW) {
        const k = r();
        if (k < 0.35) { const w = 26 + r() * 22; spire(g, x, base, w, 90 + r() * 140, r); x += w + 30 + r() * 60; }
        else if (k < 0.6) { const w = 160 + r() * 80, h = 80 + r() * 40; g.fillRect(x, base - h, w, h); g.beginPath(); g.moveTo(x + 16, base - h); g.lineTo(x + w / 2, base - h - 70); g.lineTo(x + w - 16, base - h); g.fill(); spire(g, x - 12, base, 30, h + 60, r); spire(g, x + w - 18, base, 30, h + 60, r); x += w + 60; }
        else x += 80 + r() * 100;
      }
      hill(g, base, 5, r);
    },
    forest(g, r) { const base = LH - 110; for (let x = 0; x < PW; x += 10 + r() * 16) { const h = 120 + r() * 180, w = 3 + r() * 4; g.fillRect(x, base - h, w, h + 20); g.beginPath(); g.moveTo(x - 10, base - h * 0.4); g.lineTo(x + w / 2, base - h - 10); g.lineTo(x + w + 10, base - h * 0.4); g.fill(); } hill(g, base, 6, r); },
    arches(g, r) { const base = LH - 100, top = 90; g.fillRect(0, 0, PW, top); for (let x = 0; x < PW; x += 160) { g.fillRect(x, top, 32, base - top); g.beginPath(); g.moveTo(x + 32, top); g.lineTo(x + 160, top); g.lineTo(x + 160, top + 40); g.quadraticCurveTo(x + 96, top - 10, x + 32, top + 40); g.fill(); } hill(g, base, 4, r); },
    rocks(g, r) { const base = LH - 120; g.beginPath(); g.moveTo(0, LH); for (let x = 0; x <= PW; x += 30 + r() * 50) g.lineTo(x, base - r() * 200 * (0.3 + 0.7 * Math.abs(Math.sin(x / 300)))); g.lineTo(PW, LH); g.fill(); },
    // a ballroom colonnade with tall arched windows and dead chandeliers
    ballroom(g, r) {
      const base = LH - 110; g.fillRect(0, 60, PW, 26);
      for (let x = 0; x < PW; x += 150) {
        g.fillRect(x, 86, 26, base - 86);
        g.beginPath(); g.moveTo(x + 26, 86); g.lineTo(x + 150, 86); g.lineTo(x + 150, 150); g.quadraticCurveTo(x + 88, 70, x + 26, 150); g.fill();
        const cx = x + 88, cy = 150 + r() * 40; g.fillRect(cx - 1, 86, 2, cy - 86);
        g.beginPath(); g.ellipse(cx, cy, 30, 8, 0, 0, 7); g.fill();
        for (let i = -3; i <= 3; i++) g.fillRect(cx + i * 9 - 1, cy - 14, 2, 14);
        for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * 11, cy + 6); g.lineTo(cx + i * 11 + 2, cy + 22 + r() * 10); g.lineTo(cx + i * 11 + 4, cy + 6); g.fill(); }
      }
      hill(g, base, 3, r);
    },
    gears(g, r) {
      const base = LH - 110;
      const gear = (cx, cy, R) => { g.beginPath(); const n = Math.floor(R / 6); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? R : R * 0.86; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); };
      for (let x = 40; x < PW; x += 140 + r() * 160) gear(x, base - 60 - r() * 200, 40 + r() * 80);
      for (let x = 100; x < PW; x += 300 + r() * 200) { const h = 140 + r() * 160; g.fillRect(x, base - h, 30, h); g.fillRect(x - 6, base - h - 10, 42, 12); }
      hill(g, base, 3, r);
    },
    fragments(g, r) {
      for (let i = 0; i < 22; i++) {
        const x = r() * PW, y = 40 + r() * (LH - 220), w = 40 + r() * 120, h = 30 + r() * 90;
        g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.5); g.fillRect(-w / 2, -h / 2, w, h);
        g.globalCompositeOperation = 'destination-out'; if (w > 70) { g.beginPath(); g.moveTo(-8, h / 2 - 6); g.lineTo(-8, -h / 4); g.quadraticCurveTo(0, -h / 2 + 4, 8, -h / 4); g.lineTo(8, h / 2 - 6); g.fill(); }
        g.restore();
      }
    },
    peaks(g, r) { const base = LH - 110; g.beginPath(); g.moveTo(0, LH); for (let x = 0; x <= PW; x += 70 + r() * 90) g.lineTo(x, base - 60 - r() * 190); g.lineTo(PW, LH); g.fill(); },
  };
  function tree(g, x, y, len, ang, w, d, r) {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    if (d <= 0) return;
    for (let i = 0; i < 2; i++) tree(g, x2, y2, len * (0.62 + r() * 0.15), ang + (i ? 0.45 : -0.45) + (r() - 0.5) * 0.4, Math.max(1, w * 0.62), d - 1, r);
  }
  const MID = {
    trees(g, r, base) { g.lineCap = 'round'; for (let i = 0; i < 7; i++) tree(g, (i + r() * 0.7) * PW / 7, base + 10, 50 + r() * 50, -Math.PI / 2 + (r() - 0.5) * 0.2, 8 + r() * 4, 5, r); hill(g, base, 8, r); },
    graves(g, r, base) {
      MID.trees(g, r, base);
      for (let x = 30; x < PW; x += 50 + r() * 110) { const y = base + 6; if (r() < 0.5) { g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x - 8, y - 16); g.arc(x, y - 16, 8, Math.PI, 0); g.lineTo(x + 8, y); g.fill(); } else { g.fillRect(x - 2, y - 28, 4, 28); g.fillRect(x - 8, y - 21, 16, 4); } }
    },
    spires(g, r, base) { for (let x = 0; x < PW; x += 30 + r() * 70) { const h = 30 + r() * 120, w = 10 + r() * 22; g.beginPath(); g.moveTo(x - w, base + 30); g.lineTo(x, base - h); g.lineTo(x + w, base + 30); g.fill(); } hill(g, base, 4, r); },
    curtains(g, r, base) {
      for (let x = 0; x < PW; x += 420 + r() * 200) {
        const w = 120 + r() * 80;
        g.beginPath(); g.moveTo(x, 0);
        for (let i = 0; i <= 6; i++) g.lineTo(x + i * w / 6, i % 2 ? 10 : 0);
        g.lineTo(x + w * 0.55, LH * 0.55); g.quadraticCurveTo(x + w * 0.3, LH * 0.75, x, LH); g.fill();
      }
      hill(g, base, 3, r);
    },
    pipes(g, r, base) {
      g.lineWidth = 12;
      for (let y = 60; y < base; y += 120 + r() * 80) { g.beginPath(); g.moveTo(0, y); g.lineTo(PW, y); g.stroke(); for (let x = r() * 200; x < PW; x += 180 + r() * 200) g.fillRect(x - 6, y - 12, 12, 24); }
      for (let x = 60; x < PW; x += 220 + r() * 260) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, base); g.stroke(); }
      hill(g, base, 4, r);
    },
    stairs(g, r, base) {
      for (let x = 0; x < PW; x += 260 + r() * 260) {
        const n = 4 + Math.floor(r() * 6), up = r() < 0.5 ? 1 : -1;
        for (let i = 0; i < n; i++) g.fillRect(x + i * 22 * up, base - i * 18 - 18, 22, 18 + i * 18 * 0.4);
      }
      hill(g, base, 3, r);
    },
    chains(g, r, base) { g.lineWidth = 3; for (let x = 40; x < PW; x += 90 + r() * 160) { const len = 80 + r() * 220; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, len); g.stroke(); g.fillRect(x - 6, len, 12, 8); } hill(g, base, 5, r); },
  };
  function build(t) {
    const r = rng(t.id.length * 7919 + t.id.charCodeAt(0) * 131);
    const mk = () => { const c = document.createElement('canvas'); c.width = PW; c.height = LH; return c; };
    const far = mk(), mid = mk(), fg = far.getContext('2d'), mg = mid.getContext('2d');
    fg.fillStyle = t.far[1]; FAR[t.far[0]](fg, r);
    mg.fillStyle = mg.strokeStyle = t.mid[1]; MID[t.mid[0]](mg, r, LH - 70);
    return { far, mid };
  }

  // ---------- per frame ----------
  function tileX(c, img, off, y, W) { let x = -(((off % PW) + PW) % PW); for (; x < W; x += PW) c.drawImage(img, x, y); }
  function bg(c, t, climb, W, H, camX = 0) {
    if (!layers) set(cur.id);
    const th = cur, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 40; i++) c.fillRect(hsh(i, 1) * W, hsh(i, 2) * H * 0.6, 1.5, 1.5);
    if (th.moon) {
      const mx = W * 0.75 - camX * 0.02, my = H * 0.22 + climb * 0.03;
      const gl = c.createRadialGradient(mx, my, 30, mx, my, 160); gl.addColorStop(0, th.moon + '40'); gl.addColorStop(1, th.moon + '00');
      c.fillStyle = gl; c.fillRect(mx - 160, my - 160, 320, 320);
      c.fillStyle = th.moon; c.beginPath(); c.arc(mx, my, 40, 0, 7); c.fill();
      if (th.eclipse) { c.fillStyle = th.sky[0]; c.beginPath(); c.arc(mx - 4, my - 2, 38, 0, 7); c.fill(); }
      // faint light shafts falling from the moon, slowly breathing
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const a = 0.025 + 0.02 * Math.sin(t * 0.3 + i * 2), sx = mx + (i - 1) * 26, ex = mx + (i - 1.3) * 260 - 120;
        const lg = c.createLinearGradient(0, my, 0, H); lg.addColorStop(0, th.moon + '00'); lg.addColorStop(0.15, th.moon); lg.addColorStop(1, th.moon + '00');
        c.globalAlpha = a; c.fillStyle = lg; c.beginPath(); c.moveTo(sx - 8, my); c.lineTo(sx + 8, my); c.lineTo(ex + 90, H); c.lineTo(ex - 40, H); c.closePath(); c.fill();
      }
      c.restore();
    }
    tileX(c, layers.far, camX * 0.08, H - LH + 30 + climb * 0.06, W);
    // a band of fog between the two silhouette layers keeps the foreground readable
    const fy = H - LH + 300 + climb * 0.1, fg = c.createLinearGradient(0, fy, 0, fy + 220);
    fg.addColorStop(0, th.sky[1] + '00'); fg.addColorStop(0.5, th.sky[1] + '30'); fg.addColorStop(1, th.sky[1] + '00');
    c.fillStyle = fg; c.fillRect(0, fy, W, 220);
    tileX(c, layers.mid, camX * 0.25, H - LH + 40 + climb * 0.16, W);
    particles(c, th, t, W, H);
  }
  function particles(c, th, t, W, H) {
    const kind = th.fx, rise = kind === 'bubbles' || kind === 'sparks' || kind === 'spores' || kind === 'runes';
    const n = kind === 'sparks' ? 26 : kind === 'dust' || kind === 'bone' ? 30 : 18;
    for (let i = 0; i < n; i++) {
      const sp = (kind === 'sparks' ? 40 : kind === 'dust' || kind === 'bone' ? 4 : 12) + hsh(i, 3) * 14;
      const prog = (t * sp + hsh(i, 4) * H) % (H + 20);
      const y = rise ? H + 10 - prog : prog - 10, x = hsh(i, 6) * W + Math.sin(t * (0.5 + hsh(i, 7)) + i) * (kind === 'ash' ? 24 : 10);
      c.globalAlpha = (0.2 + 0.3 * hsh(i, 5)) * (kind === 'dust' ? 0.6 : 1);
      if (kind === 'bubbles') { c.strokeStyle = th.door; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 1.5 + hsh(i, 8) * 3, 0, 7); c.stroke(); }
      else if (kind === 'runes') { c.fillStyle = th.door; c.save(); c.translate(x, y); c.rotate(t * 0.3 + i); c.fillRect(-3, -0.5, 6, 1); c.fillRect(-0.5, -3, 1, 6); c.restore(); }
      else if (kind === 'ink') { c.fillStyle = th.spike; c.font = '10px Georgia, serif'; c.fillText('abcdefghijklmnopqrstuvwxyz'[Math.floor(hsh(i, 10) * 26)], x, y); }
      else if (kind === 'ice') { c.fillStyle = '#eef7ff'; c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x + 1.5, y); c.lineTo(x, y + 3); c.lineTo(x - 1.5, y); c.fill(); }
      else { c.fillStyle = kind === 'ash' ? th.top : kind === 'bone' ? '#d8cdb4' : kind === 'spores' ? th.door : kind === 'sparks' ? th.door : '#b8b4b0'; const z = kind === 'sparks' ? 2 : 1.5 + hsh(i, 9); c.fillRect(x, y, z, kind === 'ash' ? z * 1.6 : z); }
    }
    c.globalAlpha = 1;
  }
  function post(c, W, H) {
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
    c.fillStyle = v; c.fillRect(0, 0, W, H);
  }
  const thumbs = {};
  function thumb(id) {
    if (thumbs[id]) return thumbs[id];
    const keep = cur, keepL = layers, t = get(id), cv = document.createElement('canvas'); cv.width = 480; cv.height = 272; const g = cv.getContext('2d');
    cur = t; layers = build(t); g.scale(0.5, 0.5); bg(g, 0, 0, 960, 544);
    g.fillStyle = t.tile; g.fillRect(0, 480, 960, 64); g.fillStyle = t.top; g.fillRect(0, 480, 960, 5);
    cur = keep; layers = keepL;
    return (thumbs[id] = cv.toDataURL('image/jpeg', 0.85));
  }
  return { list, set, get: () => cur, bg, post, thumb };
})();
