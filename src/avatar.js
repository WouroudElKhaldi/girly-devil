// Procedural dark-fantasy character (realistic proportions, glowing eyes) with wardrobe options.
// Space: feet at y=0, top of head ~ y=-48, facing +x.
export const Avatar = (() => {
  const O = {
    skins: ['#efdcd2', '#dcb9a3', '#b98a6c', '#8a5d43', '#5a3a2a', '#a3a8ab', '#8e2f2f'],
    hairColors: ['#0d0b0e', '#1c2233', '#3a2418', '#6b4a33', '#cbbfa8', '#ecebe8', '#7a0f1a', '#3c1767', '#1f4d4a'],
    eyeColors: ['#ff2a2a', '#b05cff', '#e8f4ff', '#5dff8a', '#ffb020', '#2ad4ff'],
    colors: ['#141216', '#3a0a12', '#5c0f1c', '#2a1340', '#1a1f33', '#1f2a22', '#3b3f45', '#d8d0c4', '#5a1e10', '#6b5b2e'],
    hair: [['long', 'Long'], ['wavy', 'Waves'], ['pony', 'High Pony'], ['braids', 'Braids'], ['bob', 'Sharp Bob'], ['short', 'Short'], ['undercut', 'Undercut'], ['messy', 'Messy'], ['buzz', 'Buzz Cut', 3]],
    outfit: [['gothdress', 'Gothic Dress'], ['corset', 'Corset'], ['trench', 'Trench Coat'], ['hoodie', 'Hood Up'], ['leather', 'Leather'], ['suit', 'Victorian'], ['robe', 'Ritual Robe', 6], ['armor', 'Bone Armor', 12]],
    acc: [['none', 'None'], ['horns', 'Devil Horns'], ['ram', 'Ram Horns', 2], ['thorns', 'Thorn Crown', 3], ['veil', 'Veil'], ['mask', 'Bone Mask', 5], ['halo', 'Broken Halo', 7], ['crown', 'Black Crown', 9]],
    back: [['none', 'None'], ['tail', 'Devil Tail'], ['cape', 'Torn Cape', 3], ['batwings', 'Bat Wings', 6], ['bonewings', 'Bone Wings', 10], ['feathers', 'Fallen Wings', 14]],
  };
  const PRESETS = {
    girl: { gender: 'girl', skin: 0, hair: 'long', hairColor: 0, eye: 0, outfit: 'gothdress', outfitColor: 1, shoeColor: 0, acc: 'horns', back: 'tail' },
    boy: { gender: 'boy', skin: 1, hair: 'messy', hairColor: 0, eye: 0, outfit: 'trench', outfitColor: 0, shoeColor: 0, acc: 'horns', back: 'tail' },
  };
  const preset = g => ({ ...PRESETS[g] });
  function sanitize(av) {
    const p = PRESETS[av && av.gender === 'boy' ? 'boy' : 'girl'], out = { ...p, ...(av || {}) };
    for (const k of ['hair', 'outfit', 'acc', 'back']) if (!O[k].some(o => o[0] === out[k])) out[k] = p[k];
    const idx = (k, arr) => { if (!(out[k] >= 0 && out[k] < arr.length)) out[k] = p[k]; };
    idx('skin', O.skins); idx('hairColor', O.hairColors); idx('eye', O.eyeColors); idx('outfitColor', O.colors); idx('shoeColor', O.colors);
    return out;
  }
  const HOOD = { hoodie: 1, robe: 1 };
  const PANTS = { trench: 1, hoodie: 1, leather: 1, suit: 1, armor: 1, robe: 1 };
  const LINE = 'rgba(0,0,0,.55)', BONE = '#d9cfbd', STOCK = '#121014';

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const k = f < 0 ? 0 : 255, a = Math.abs(f);
    r = Math.round(r + (k - r) * a); g = Math.round(g + (k - g) * a); b = Math.round(b + (k - b) * a);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  // fill current path with a soft side-lit gradient + fine dark edge
  let MODE = 'body', RIM = '#ff5466', FLAT = '#0b0809';
  const BASE = [7, 5, 9];
  function sil(col) {
    if (typeof col !== 'string' || col[0] !== '#') return '#0a070b';
    const n = parseInt(col.slice(1, 7), 16), k = 0.86;
    const ch = (v, b) => Math.round(v + (b - v) * k);
    return `rgb(${ch(n >> 16, BASE[0])},${ch((n >> 8) & 255, BASE[1])},${ch(n & 255, BASE[2])})`;
  }
  const RAW = Symbol('raw');
  function wrap(ctx) {
    return new Proxy(ctx, {
      get(t, p) { if (p === RAW) return t; if (p === 'stroke' && MODE === 'rim' && t.lineWidth < 0.9) return () => {}; const v = t[p]; return typeof v === 'function' ? v.bind(t) : v; },
      set(t, p, v) {
        if (p === 'fillStyle' || p === 'strokeStyle') v = MODE === 'rim' ? RIM : MODE === 'flat' ? FLAT : sil(v);
        t[p] = v; return true;
      },
    });
  }
  const raw = c => c[RAW] || c;
  function paint(c, col, x0, x1, lw = 0.55) {
    c.fillStyle = col; c.fill(); return;
    const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, shade(col, -0.45)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, 0.12));
    c.fillStyle = g; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = LINE; c.stroke(); }
  }
  const P = (c, pts) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); };
  function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
  function glow(c, x, y, r, col, a = 0.9) {
    if (MODE !== 'body') return; c = raw(c);
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  }
  const Avatar_shadeSkin = s => shade(s, -0.28);
  // kept for compatibility (tiny shape helper)
  function heart(c, x, y, s) { c.beginPath(); c.arc(x, y + s * 0.5, s * 0.5, 0, Math.PI * 2); }

  // st: {t, run(0..1), air, face, sx, sy, blink}
  function draw(ctx, avIn, x, y, s, st = {}) {
    const c = wrap(ctx); // rim offset is in screen px so it stays ~1px at any zoom
    RIM = st.rim || RIM;
    if (st.flat) { FLAT = st.flat; MODE = 'flat'; drawBody(c, avIn, x, y, s, st); MODE = 'body'; return; }
    MODE = 'rim'; ctx.save(); ctx.globalAlpha *= 0.85; drawBody(c, avIn, x - 1.2, y - 1.1, s, st); ctx.restore();
    MODE = 'body'; drawBody(c, avIn, x, y, s, st);
  }
  function drawBody(c, avIn, x, y, s, st) {
    const av = sanitize(avIn);
    const t = st.t || 0, run = st.run || 0, air = !!st.air, girl = av.gender !== 'boy';
    const skin = '#2a2224', hc = O.hairColors[av.hairColor], ec = O.eyeColors[av.eye];
    const oc = O.colors[av.outfitColor], shoe = O.colors[av.shoeColor];
    const leg = PANTS[av.outfit] ? shade(oc === '#141216' ? '#1d1b21' : oc, -0.35) : STOCK;
    const ph = t * 14;
    const bob = air ? 0 : run > 0.1 ? -Math.abs(Math.sin(ph)) * 1.2 : Math.sin(t * 2.2) * 0.3;
    const lean = run * 0.1 + (air ? 0.04 : 0);
    c.save(); c.translate(x, y); c.scale(s * (st.face || 1) * (st.sx || 1), s * (st.sy || 1));
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.translate(0, bob);

    const SH = girl ? 3.7 : 4.7, WA = girl ? 2.3 : 3.2, HI = girl ? 3.5 : 3.4; // shoulders / waist / hips half-widths
    const hipY = -21, shY = -35.5, headY = -41.4;

    // ---------- back layer ----------
    c.save(); c.translate(0, hipY); c.rotate(lean); c.translate(0, -hipY);
    backLayer(c, av.back, oc, t, run, air);
    hairBack(c, av, hc, t, run);
    c.restore();

    // ---------- legs ----------
    const legs = [];
    for (const sd of [-1, 1]) {
      const p = ph + (sd > 0 ? 0 : Math.PI);
      let th, kn;
      if (air) { th = sd > 0 ? -0.55 : 0.35; kn = sd > 0 ? 0.9 : 0.5; }
      else { th = run * 0.7 * Math.sin(p); kn = run * (0.25 + 0.95 * Math.max(0, Math.sin(p - 1.3))); }
      legs.push([sd, th, kn]);
    }
    for (const [sd, th, kn] of legs) {
      c.save(); c.translate(sd * 1.3, hipY); c.rotate(th);
      const lc = sd < 0 ? shade(leg, -0.25) : leg;
      P(c, [-1.9, 0, 1.9, 0, 1.4, 10.6, -1.3, 10.6]); paint(c, lc, -2, 2, 0.4);
      c.translate(0, 10.3); c.rotate(kn);
      P(c, [-1.35, 0, 1.4, 0, 1.15, 8.4, -1.1, 8.4]); paint(c, lc, -1.4, 1.4, 0.4);
      // boot
      const bc = sd < 0 ? shade(shoe, -0.25) : shoe;
      c.beginPath(); c.moveTo(-1.4, 5.6); c.lineTo(1.4, 5.6); c.lineTo(1.6, 8.6); c.quadraticCurveTo(4.6, 8.8, 4.4, 10.3); c.lineTo(-1.6, 10.3); c.closePath(); paint(c, bc, -1.6, 4.6, 0.45);
      c.restore();
    }

    // ---------- torso ----------
    c.save(); c.translate(0, hipY); c.rotate(lean); c.translate(0, -hipY);
    arm(c, av, -1, oc, skin, t, run, air, shY);
    outfit(c, av, oc, t, run, SH, WA, HI, hipY, shY, air);
    // neck + head
    P(c, [-0.7, -37.6, 1.8, -37.6, 2, shY + 0.6, -1, shY + 0.6]); paint(c, Avatar_shadeSkin(skin), -1, 2, 0.4);
    head(c, av, skin, hc, ec, t, st.blink, girl, headY);
    arm(c, av, 1, oc, skin, t, run, air, shY);
    c.restore();
    c.restore();
  }

  function arm(c, av, sd, oc, skin, t, run, air, shY) {
    const sw = air ? (sd > 0 ? -1.1 : 0.9) : -Math.sin(t * 14 + (sd > 0 ? Math.PI : 0)) * run * 0.85 + (run < 0.1 ? Math.sin(t * 2.2 + sd) * 0.03 : 0);
    const sleeve = av.outfit === 'corset' || av.outfit === 'armor' || av.outfit === 'leather' ? '#1b191d' : oc;
    const col = sd < 0 ? shade(sleeve, -0.3) : sleeve;
    c.save(); c.translate(sd < 0 ? -0.6 : 0.9, shY + 1); c.rotate(sw * 0.9);
    P(c, [-1.6, -0.6, 1.6, -0.6, 1.25, 7.4, -1.2, 7.4]); paint(c, col, -1.6, 1.6, 0.4);
    c.translate(0, 7.1); c.rotate(-0.25 - run * 0.7 - (air ? 0.4 : 0));
    P(c, [-1.25, 0, 1.25, 0, 1, 6.2, -0.95, 6.2]); paint(c, col, -1.3, 1.3, 0.4);
    if (av.outfit === 'armor') { P(c, [-1.3, 1.5, 1.3, 1.5, 1.2, 5, -1.2, 5]); paint(c, BONE, -1.3, 1.3, 0.4); }
    c.beginPath(); c.moveTo(-0.9, 6); c.lineTo(1, 6); c.quadraticCurveTo(1.3, 7.8, 0.4, 8.6); c.quadraticCurveTo(-0.9, 8.2, -0.9, 6); paint(c, sd < 0 ? shade(skin, -0.35) : shade(skin, -0.1), -1, 1.2, 0.35);
    c.restore();
  }

  function outfit(c, av, oc, t, run, SH, WA, HI, hipY, shY, air) {
    const o = av.outfit, flow = run * 2.4 + (air ? 1.5 : 0) + Math.sin(t * 3) * 0.3;
    const torso = col => { c.beginPath(); c.moveTo(-SH, shY); c.quadraticCurveTo(0, shY - 1.2, SH, shY); c.quadraticCurveTo(WA + 0.4, shY + 5, WA, -27); c.lineTo(HI, hipY + 0.5); c.lineTo(-HI, hipY + 0.5); c.lineTo(-WA, -27); c.quadraticCurveTo(-WA - 0.4, shY + 5, -SH, shY); c.closePath(); paint(c, col, -SH, SH); };
    if (o === 'gothdress' || o === 'corset') {
      // skirt
      const hem = o === 'gothdress' ? -5 : -13.5, wide = o === 'gothdress' ? 8.5 : 6.5;
      c.beginPath(); c.moveTo(-WA - 0.3, -27);
      c.lineTo(WA + 0.3, -27); c.quadraticCurveTo(wide - 2, hem - 8, wide, hem);
      const n = 7; for (let i = 0; i <= n; i++) { const xx = wide - (i / n) * (wide * 2 + flow), yy = hem + (i % 2 ? -1.8 : 0.6); c.lineTo(xx, yy); }
      c.quadraticCurveTo(-wide + 1 - flow, hem - 8, -WA - 0.3, -27); c.closePath(); paint(c, o === 'corset' ? shade(oc, -0.2) : oc, -wide - flow, wide);
      if (o === 'corset') { c.beginPath(); c.moveTo(-wide + 1, hem - 3.5); c.lineTo(wide - 1, hem - 3.5); c.strokeStyle = shade(oc, 0.25); c.lineWidth = 0.4; c.stroke(); }
      torso(o === 'corset' ? '#1b191d' : oc);
      if (o === 'corset') {
        P(c, [-WA - 0.6, -32, WA + 0.6, -32, WA + 0.3, -26, -WA - 0.3, -26]); paint(c, oc, -WA, WA, 0.4);
        c.strokeStyle = BONE; c.lineWidth = 0.3; c.beginPath(); for (let i = 0; i < 4; i++) { const yy = -31.3 + i * 1.4; c.moveTo(-0.7, yy); c.lineTo(0.7, yy + 1.2); c.moveTo(0.7, yy); c.lineTo(-0.7, yy + 1.2); } c.stroke();
      } else {
        // lace collar + waist ribbon
        c.beginPath(); c.moveTo(-1.6, shY + 0.4); c.lineTo(0.3, shY + 2.6); c.lineTo(2.4, shY + 0.4); c.strokeStyle = shade(oc, 0.35); c.lineWidth = 0.6; c.stroke();
        c.fillStyle = shade(oc, -0.5); c.fillRect(-WA - 0.2, -27.6, WA * 2 + 0.4, 1.2);
      }
    } else if (o === 'trench' || o === 'suit') {
      // coat tails behind
      const len = o === 'trench' ? -8 : -15;
      c.beginPath(); c.moveTo(-HI, hipY); c.lineTo(HI + 0.6, hipY); c.lineTo(HI + 1.2, len); c.lineTo(-HI - 1.2 - flow * 1.4, len + 1 - flow * 0.3); c.closePath(); paint(c, shade(oc, -0.15), -HI - flow, HI);
      torso(o === 'suit' ? shade(oc, -0.1) : '#2a272c');
      if (o === 'suit') { P(c, [-WA + 0.5, shY + 2, WA, shY + 2, WA - 0.2, -22, -WA + 0.6, -22]); paint(c, oc, -WA, WA, 0.35); c.fillStyle = BONE; P(c, [0, shY + 0.6, 1.6, shY + 0.6, 0.8, shY + 3.6]); c.fill(); }
      // coat front panels
      c.beginPath(); c.moveTo(SH, shY); c.lineTo(SH - 1.8, shY - 1.5); c.lineTo(1.2, shY + 4); c.lineTo(1.6, hipY); c.lineTo(HI + 0.5, hipY); c.quadraticCurveTo(WA + 0.6, -28, SH, shY); c.closePath(); paint(c, oc, 0, SH);
      if (o === 'trench') { c.fillStyle = shade(oc, -0.5); c.fillRect(-WA - 0.4, -26.5, WA * 2 + 0.8, 1.1); c.beginPath(); c.moveTo(-SH + 0.5, shY); c.lineTo(-SH - 0.2, shY - 3); c.lineTo(-1, shY - 0.5); c.closePath(); paint(c, oc, -SH, 0, 0.35); }
    } else if (o === 'hoodie') {
      torso(oc);
      P(c, [-1.6, -25.5, 2.6, -25.5, 2.2, -22.8, -1.2, -22.8]); paint(c, shade(oc, -0.2), -1.6, 2.6, 0.35);
      c.strokeStyle = shade(oc, 0.3); c.lineWidth = 0.3; c.beginPath(); c.moveTo(1, shY + 1.2); c.lineTo(0.8, shY + 5); c.moveTo(2, shY + 1); c.lineTo(2.2, shY + 4.6); c.stroke();
    } else if (o === 'leather') {
      torso('#19171b');
      P(c, [-SH, shY, SH, shY, HI + 0.3, -23, -HI - 0.3, -23]); paint(c, oc === '#141216' ? '#1f1d22' : oc, -SH, SH);
      c.strokeStyle = '#8c8790'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(1.4, shY + 0.6); c.lineTo(0.8, -23.2); c.stroke();
      c.fillStyle = '#b9b3bd'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-SH + 0.8 + i * 0.9, shY + 0.6, 0.3, 0, 7); c.fill(); }
    } else if (o === 'robe') {
      c.beginPath(); c.moveTo(-SH, shY); c.lineTo(SH, shY); c.quadraticCurveTo(HI + 3, -14, HI + 3.5, -0.8);
      for (let i = 0; i <= 6; i++) c.lineTo(HI + 3.5 - i / 6 * (HI * 2 + 7 + flow), -0.8 + (i % 2 ? -1.2 : 0));
      c.quadraticCurveTo(-HI - 3 - flow * 0.6, -14, -SH, shY); c.closePath(); paint(c, oc, -SH - 3, SH + 3);
      c.fillStyle = shade(oc, -0.5); c.fillRect(-WA - 0.5, -26.5, WA * 2 + 1, 1);
    } else if (o === 'armor') {
      torso('#1b191d');
      for (let i = 0; i < 4; i++) { const yy = shY + 2 + i * 2.2, w = SH - 0.6 - i * 0.45; c.beginPath(); c.moveTo(-w, yy); c.quadraticCurveTo(0.5, yy - 1, w + 0.5, yy); c.lineTo(w, yy + 1.1); c.quadraticCurveTo(0.5, yy, -w + 0.4, yy + 1.1); c.closePath(); paint(c, BONE, -w, w, 0.3); }
      ell(c, SH - 0.6, shY + 0.6, 2.3, 1.5, -0.3); paint(c, BONE, SH - 3, SH + 2, 0.4);
      P(c, [-HI - 0.4, hipY + 0.5, HI + 0.4, hipY + 0.5, HI + 0.8, -16, -HI - 0.8, -16]); paint(c, '#1b191d', -HI, HI, 0.4);
    }
    if (o === 'robe') { glow(c, 1.2, -30, 4, '#ff3a3a', 0.5); if (MODE === 'body') raw(c).strokeStyle = '#ff5a4a'; c.lineWidth = 0.35; c.beginPath(); c.arc(1, -30, 1.6, 0, 7); c.moveTo(1, -32); c.lineTo(1, -28); c.moveTo(-0.4, -29.4); c.lineTo(2.4, -29.4); c.stroke(); }
  }

  function head(c, av, skin, hc, ec, t, blink, girl, hy) {
    const hood = HOOD[av.outfit];
    if (hood) { // hood back
      c.beginPath(); c.moveTo(4.5, hy - 2); c.quadraticCurveTo(4, hy - 7.5, -0.8, hy - 6.6); c.quadraticCurveTo(-6.4, hy - 5, -6, hy + 2.5); c.quadraticCurveTo(-5.5, hy + 6, -2, hy + 7); c.lineTo(3.4, hy + 6.8); c.closePath();
      paint(c, shade(O.colors[av.outfitColor], -0.1), -6, 5);
    }
    // skull + jaw (3/4 profile)
    c.beginPath(); c.moveTo(-3.6, hy + 1.2);
    c.bezierCurveTo(-4.8, hy - 3.8, -1.5, hy - 5.6, 1.6, hy - 5);
    c.bezierCurveTo(3.8, hy - 4.4, 4.6, hy - 2.4, 4.5, hy - 0.6);
    c.lineTo(5.1, hy + 1.1); c.lineTo(4.5, hy + 1.6); c.lineTo(4.5, hy + 2.8);
    c.quadraticCurveTo(4.2, hy + 4.8, 2.6, hy + 5.1); c.quadraticCurveTo(0.4, hy + 4.9, -1, hy + 3.4); c.quadraticCurveTo(-2.6, hy + 3.2, -3.6, hy + 1.2);
    c.closePath(); paint(c, skin, -4.6, 5.2, 0.45);
    // cheek shadow
    c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.moveTo(-1, hy + 3.4); c.quadraticCurveTo(1.5, hy + 2.5, 2.4, hy + 5); c.quadraticCurveTo(0.4, hy + 4.9, -1, hy + 3.4); c.fill();
    if (hood) { c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.moveTo(-4, hy - 4); c.lineTo(5.5, hy - 4); c.lineTo(5.2, hy + 0.5); c.lineTo(-4, hy + 2); c.fill(); }
    // eyes: glowing slits
    const bl = blink ? 0.15 : 1;
    if (MODE === 'flat' && !blink) { const R = raw(c); R.fillStyle = ec; R.fillRect(1.1, hy - 1, 1.2, 1); R.fillRect(3.3, hy - 1, 1.3, 1); }
    if (MODE === 'body' && !blink) for (const [ex, k] of [[1.7, 0.6], [3.9, 1]]) {
      glow(c, ex, hy - 0.5, hood ? 3 : 2.4, ec, 0.55 * k);
      const R = raw(c); R.save(); R.globalAlpha *= 0.75 + 0.25 * k;
      R.fillStyle = ec; R.beginPath(); R.ellipse(ex, hy - 0.5, 0.5, 0.36, 0.1, 0, Math.PI * 2); R.fill();
      R.fillStyle = '#fff'; R.globalAlpha *= 0.6; R.beginPath(); R.arc(ex, hy - 0.5, 0.18, 0, Math.PI * 2); R.fill(); R.restore();
    }
    if (!hood) {
      // brows (angled = menace), lashes, lips
      c.strokeStyle = shade(hc, -0.3); c.lineWidth = girl ? 0.35 : 0.5;
      c.beginPath(); c.moveTo(0.4, hy - 2); c.lineTo(2.2, hy - 1.4); c.moveTo(3, hy - 1.5); c.lineTo(4.7, hy - 2.1); c.stroke();
      if (girl) { c.strokeStyle = '#050304'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(4.8, hy - 0.8); c.lineTo(5.5, hy - 1.3); c.stroke(); }
      c.strokeStyle = girl ? '#3a0710' : 'rgba(0,0,0,.45)'; c.lineWidth = girl ? 0.55 : 0.35; c.beginPath(); c.moveTo(3.2, hy + 3.3); c.quadraticCurveTo(3.9, hy + 3.1, 4.4, hy + 3.35); c.stroke();
      hairFront(c, av.hair, hc, t, hy);
    } else { // hood front rim
      c.beginPath(); c.moveTo(5.4, hy - 3.6); c.quadraticCurveTo(3.6, hy - 7.4, -1, hy - 6.8); c.quadraticCurveTo(2.4, hy - 6.4, 4.6, hy - 2); c.closePath(); paint(c, O.colors[av.outfitColor], -1, 5.4, 0.35);
    }
    accessory(c, av.acc, t, hy, hood, ec);
  }

  function hairBack(c, av, hc, t, run) {
    if (HOOD[av.outfit]) return;
    const h = av.hair, hy = -41.4, sway = Math.sin(t * 3) * 0.6 - run * 2.2, dk = shade(hc, -0.25);
    c.save();
    if (h === 'long' || h === 'wavy') {
      const end = -25.5;
      c.beginPath(); c.moveTo(1, hy - 5); c.quadraticCurveTo(-5.5, hy - 4.5, -5.2, hy + 2);
      if (h === 'wavy') { for (let y = hy + 2, i = 0; y < end; y += 3, i++) c.quadraticCurveTo(-6.6 + sway * (y - hy) / 18 + (i % 2 ? -1.2 : 1.2), y + 1.5, -5.4 + sway * (y - hy) / 18, y + 3); }
      else c.quadraticCurveTo(-6 + sway, -32, -5 + sway * 1.3, end);
      c.lineTo(-1 + sway, end - 1.4); c.lineTo(0.8, end + 1); c.quadraticCurveTo(-0.5, -34, 1, hy + 3.8); c.closePath(); paint(c, dk, -6, 2);
    } else if (h === 'pony') {
      c.save(); c.translate(-3.2, hy - 4.2); c.rotate(0.5 + sway * 0.12 + Math.sin(t * 5) * 0.05);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-3.6, 5, -1.2, 13); c.quadraticCurveTo(-0.4, 15, 0.2, 13.5); c.quadraticCurveTo(1.4, 6, 1.4, 0.4); c.closePath(); paint(c, dk, -3.6, 1.4);
      c.restore();
    } else if (h === 'braids') {
      for (const off of [-4.5, -2.4]) for (let i = 0; i < 6; i++) { ell(c, off + sway * i * 0.12, hy + 3.5 + i * 2.1, 1.15, 1.25); paint(c, i % 2 ? dk : hc, off - 1.2, off + 1.2, 0.35); }
    } else if (h === 'bob') {
      c.beginPath(); c.moveTo(1, hy - 5.4); c.quadraticCurveTo(-6, hy - 5, -5.6, hy + 4.8); c.lineTo(-0.4, hy + 5.2); c.closePath(); paint(c, dk, -6, 1);
    }
    c.restore();
  }
  function hairFront(c, h, hc, t, hy) {
    // cap
    c.beginPath(); c.moveTo(-3.9, hy + 1.4);
    c.bezierCurveTo(-5.4, hy - 4.2, -1.6, hy - 6.4, 1.8, hy - 5.6);
    c.bezierCurveTo(4.2, hy - 5, 5.2, hy - 3.4, 4.9, hy - 1.6);
    if (h === 'buzz') { c.lineTo(4.4, hy - 2.6); c.quadraticCurveTo(1, hy - 4.6, -2.6, hy - 2.4); }
    else if (h === 'short' || h === 'undercut' || h === 'messy') { c.quadraticCurveTo(3.4, hy - 2.6, 2.4, hy - 2.8); c.quadraticCurveTo(-0.5, hy - 3.2, -2.4, hy - 1); }
    else { c.quadraticCurveTo(4.6, hy - 1, 5.1, hy + 0.2); c.quadraticCurveTo(3.4, hy - 2.4, 1.6, hy - 3); c.quadraticCurveTo(-0.6, hy - 2.6, -2.2, hy + 0.6); }
    c.lineTo(-2.6, hy + (h === 'bob' ? 4.6 : h === 'long' || h === 'wavy' ? 3 : 0.6)); c.closePath();
    if (h === 'buzz') { c.globalAlpha = 0.75; paint(c, hc, -5, 5, 0.3); c.globalAlpha = 1; return; }
    paint(c, hc, -5, 5.2, 0.4);
    if (h === 'messy' || h === 'undercut') {
      c.beginPath();
      if (h === 'messy') { c.moveTo(-3.6, hy - 3.5); c.lineTo(-5.6, hy - 5.6); c.lineTo(-2, hy - 5.4); c.lineTo(-1.4, hy - 7.4); c.lineTo(1, hy - 5.8); c.lineTo(3.4, hy - 7); c.lineTo(3.4, hy - 5); c.lineTo(5.8, hy - 4.6); c.lineTo(4.4, hy - 3); c.closePath(); }
      else { c.moveTo(-2.5, hy - 5); c.quadraticCurveTo(2, hy - 8.2, 6.2, hy - 4); c.quadraticCurveTo(4.6, hy - 3.2, 4.2, hy - 1.8); c.quadraticCurveTo(1.6, hy - 4.6, -2.5, hy - 3.6); c.closePath(); }
      paint(c, hc, -5, 6, 0.4);
    }
    if (h === 'pony') { ell(c, -3.2, hy - 4.2, 0.9, 0.7); c.fillStyle = '#2a2a2e'; c.fill(); }
    // sheen
    c.save(); c.globalAlpha = 0.18; c.strokeStyle = '#fff'; c.lineWidth = 0.5; c.beginPath(); c.arc(0.2, hy - 0.6, 4.2, -2.3, -1.5); c.stroke(); c.restore();
  }

  function backLayer(c, b, oc, t, run, air) {
    if (b === 'tail') {
      // one smooth S-curve + small arrowhead aligned with the curve's end
      const w = Math.sin(t * 2.6) * 1.2, sw = run * 2.5;
      const p0 = [-3, -16], c1 = [-12 - sw, -4 + w], p1 = [-13 - sw * 1.4, -15 + w];
      c.beginPath(); c.moveTo(p0[0], p0[1]); c.quadraticCurveTo(c1[0], c1[1], p1[0], p1[1]);
      c.lineWidth = 1.1; c.strokeStyle = '#2a0a10'; c.stroke();
      const ang = Math.atan2(p1[1] - c1[1], p1[0] - c1[0]);
      c.save(); c.translate(p1[0], p1[1]); c.rotate(ang);
      c.beginPath(); c.moveTo(3, 0); c.lineTo(-0.6, -1.7); c.lineTo(0.2, 0); c.lineTo(-0.6, 1.7); c.closePath(); c.fillStyle = '#2a0a10'; c.fill();
      c.restore();
    }
    if (b === 'cape') {
      const f = run * 4 + (air ? 2 : 0) + Math.sin(t * 2.6) * 0.5;
      c.beginPath(); c.moveTo(-3, -36); c.lineTo(2, -36);
      c.quadraticCurveTo(-1, -20, -3 - f * 0.8, -3);
      for (let i = 0; i < 7; i++) c.lineTo(-3 - f * 0.8 - i * (1.6 + f * 0.35), -3 + (i % 2 ? -2.6 : 0) - i * f * 0.12);
      c.quadraticCurveTo(-8 - f * 1.4, -22, -3, -36); c.closePath(); paint(c, shade(oc, -0.35), -14 - f * 3, 2);
    }
    if (b === 'batwings' || b === 'bonewings' || b === 'feathers') {
      const flap = Math.sin(t * (air ? 16 : 2.6)) * (air ? 0.45 : 0.08) - (b === 'feathers' ? 0.25 : 0);
      for (const [k, dim] of [[0.82, -0.3], [1, 0]]) {
        c.save(); c.translate(-1.5, -33); c.rotate(-0.35 - flap * k); c.scale(k, k);
        if (b === 'feathers') {
          for (let i = 0; i < 9; i++) { c.save(); c.rotate(-0.25 - i * 0.16); ell(c, -10 - i * 0.6, 0, 9 - i * 0.45, 1.6, 0); paint(c, shade('#1a1620', dim - i * 0.02), -20, 0, 0.3); c.restore(); }
        } else {
          const fingers = [[-20, -11], [-21, -3], [-17, 4], [-10, 8]];
          if (b === 'batwings') {
            c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, -10); c.lineTo(fingers[0][0], fingers[0][1]);
            for (let i = 1; i < fingers.length; i++) { const [px, py] = fingers[i - 1], [x2, y2] = fingers[i]; c.quadraticCurveTo((px + x2) / 2 + 2.5, (py + y2) / 2 + 1, x2, y2); }
            c.quadraticCurveTo(-5, 7, 0, 3); c.closePath(); paint(c, shade('#2a0f17', dim), -22, 0, 0.4);
          }
          c.strokeStyle = b === 'bonewings' ? shade(BONE, dim * 0.6) : shade('#120709', dim); c.lineWidth = b === 'bonewings' ? 1.1 : 0.7;
          c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, -10); for (const [fx, fy] of fingers) { c.moveTo(-8, -10); c.lineTo(fx, fy); } c.stroke();
          if (b === 'bonewings') { c.fillStyle = BONE; for (const [fx, fy] of fingers) { ell(c, fx, fy, 0.7, 0.7); c.fill(); } ell(c, -8, -10, 1.1, 1.1); c.fill(); }
        }
        c.restore();
      }
    }
  }

  function accessory(c, a, t, hy, hood, ec) {
    if (a === 'horns') for (const [bx, sc, dim] of [[-1.2, 0.8, -0.3], [2, 1, 0]]) {
      c.save(); c.translate(bx, hy - 4.2); c.scale(sc, sc); c.rotate(0.15);
      c.beginPath(); c.moveTo(-1.3, 0.8); c.bezierCurveTo(-1.5, -2.4, 0.4, -4.4, 3.4, -5.2); c.bezierCurveTo(1.6, -3.4, 1.1, -1.4, 1.3, 0.6); c.closePath();
      const g = '#3a0a12';
      c.fillStyle = g; c.fill(); c.lineWidth = 0.35; c.strokeStyle = LINE; c.stroke(); c.restore();
    }
    if (a === 'ram') {
      c.save(); c.translate(-0.8, hy - 2.2);
      c.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40, ang = -1.2 - k * 5.2, r = 4.6 - k * 3.2; const px = Math.cos(ang) * r, py = Math.sin(ang) * r; i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.lineWidth = 2.1; c.strokeStyle = '#3a2c22'; c.stroke(); c.lineWidth = 1.1; c.strokeStyle = '#8a7660'; c.stroke(); c.restore();
    }
    if (a === 'thorns') {
      c.strokeStyle = '#2b1a12'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0.6, hy - 4.6, 5, 1.3, -0.08, 0, 7); c.stroke();
      c.beginPath(); for (let i = 0; i < 10; i++) { const ang = i / 10 * Math.PI * 2, px = 0.6 + Math.cos(ang) * 5, py = hy - 4.6 + Math.sin(ang) * 1.3; c.moveTo(px, py); c.lineTo(px + Math.cos(ang) * 1.2, py - 1.3); } c.stroke();
    }
    if (a === 'veil') {
      c.save(); c.globalAlpha = 0.6; c.beginPath(); c.moveTo(-2, hy - 5.6); c.quadraticCurveTo(4, hy - 7, 6, hy - 2.2); c.lineTo(6.2, hy + 1.6);
      c.quadraticCurveTo(0, hy + 2, -6.5, hy + 12 + Math.sin(t * 2) * 0.5); c.lineTo(-5.2, hy - 1); c.closePath(); c.fillStyle = '#060507'; c.fill();
      c.globalAlpha = 0.25; c.strokeStyle = '#555'; c.lineWidth = 0.2; for (let i = -6; i < 7; i += 1.2) { c.beginPath(); c.moveTo(i, hy - 6); c.lineTo(i - 3, hy + 10); c.stroke(); }
      c.restore(); c.fillStyle = '#060507'; ell(c, -1.6, hy - 5.4, 1.4, 0.9); c.fill();
    }
    if (a === 'mask') {
      c.beginPath(); c.moveTo(-0.8, hy - 4); c.quadraticCurveTo(3.6, hy - 5.2, 5.2, hy - 1.6); c.lineTo(5.6, hy + 1.2); c.lineTo(4.3, hy + 1.6); c.lineTo(3.6, hy + 1); c.lineTo(2.8, hy + 1.5); c.quadraticCurveTo(0, hy + 1.8, -0.8, hy + 0.6); c.closePath();
      paint(c, BONE, -1, 5.6, 0.4);
      c.fillStyle = '#0a0607'; for (const ex of [1.5, 3.9]) { ell(c, ex, hy - 0.4, 1.1, 0.9); c.fill(); }
      for (const ex of [1.5, 3.9]) glow(c, ex, hy - 0.4, 2.2, ec, 0.8);
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 0.25; c.beginPath(); c.moveTo(2.6, hy - 4.6); c.lineTo(2.2, hy - 2.6); c.lineTo(2.8, hy - 1.8); c.stroke();
    }
    if (a === 'halo') {
      const yy = hy - 8.6 + Math.sin(t * 1.6) * 0.4;
      c.save(); c.translate(0.4, yy); c.rotate(-0.12);
      glow(c, 0, 0, 7, '#fff2c4', 0.25);
      c.lineWidth = 0.9; if (MODE === 'body') raw(c).strokeStyle = '#e9d9a6'; c.beginPath(); c.ellipse(0, 0, 4.8, 1.3, 0, 0.5, Math.PI * 2 - 0.3); c.stroke();
      if (MODE === 'body') raw(c).fillStyle = '#e9d9a6'; c.fillRect(5.6, -1.6 + Math.sin(t * 2) * 0.3, 0.7, 0.7); c.fillRect(6.4, 0.4 + Math.sin(t * 2.4) * 0.3, 0.5, 0.5);
      c.restore();
    }
    if (a === 'crown') {
      c.save(); c.translate(0.6, hy - 4.6);
      c.beginPath(); c.moveTo(-3.6, 0.6); c.lineTo(-4, -2.4); c.lineTo(-2.4, -1); c.lineTo(-1.4, -4.4); c.lineTo(0, -1.4); c.lineTo(1.4, -4.6); c.lineTo(2.4, -1); c.lineTo(4, -2.6); c.lineTo(3.8, 0.8); c.closePath();
      paint(c, '#2a2630', -4, 4, 0.35); glow(c, 0.2, -0.4, 2, '#ff2a2a', 0.8); if (MODE === 'body') { raw(c).fillStyle = '#ff3b3b'; ell(c, 0.2, -0.4, 0.5, 0.6); c.fill(); } c.restore();
    }
  }
  return { O, preset, sanitize, draw, heart, shade, glow };
})();
