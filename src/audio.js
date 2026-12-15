// Tiny WebAudio synth: sound effects + looping chiptune music
export const Sound = (() => {
  let ctx = null, master, sfxBus, musicBus, noiseBuf;
  let sfxOn = true, musicOn = true, song = null, step = 0, nextT = 0, timer = null;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.2 : 0; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (song) startLoop();
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function tone(f, dur, type = 'square', vol = 0.15, f2 = null, at = 0, bus = sfxBus) {
    if (!ctx) return;
    const t = (at || ctx.currentTime), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.2, at = 0, bus = sfxBus, hp = 800) {
    if (!ctx) return;
    const t = at || ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + dur);
  }

  const FX = {
    jump: () => tone(420, 0.13, 'square', 0.08, 820),
    land: () => noise(0.05, 0.08, 0, sfxBus, 2000),
    spring: () => tone(300, 0.3, 'triangle', 0.2, 1200),
    die: () => { tone(600, 0.45, 'sawtooth', 0.12, 80); noise(0.3, 0.15); },
    win: () => [72, 76, 79, 84, 88].forEach((m, i) => tone(mtof(m), 0.25, 'triangle', 0.18, null, ctx.currentTime + i * 0.08)),
    heart: () => { tone(988, 0.1, 'square', 0.08); tone(1318, 0.18, 'square', 0.08, null, ctx.currentTime + 0.07); },
    pop: () => tone(900, 0.08, 'square', 0.1, 300),
    crumble: () => noise(0.35, 0.18, 0, sfxBus, 300),
    thud: () => { tone(110, 0.25, 'sine', 0.35, 40); noise(0.15, 0.2, 0, sfxBus, 200); },
    whoosh: () => noise(0.3, 0.12, 0, sfxBus, 1500),
    flip: () => tone(200, 0.25, 'sine', 0.2, 900),
    mood: () => { tone(500, 0.2, 'triangle', 0.15, 250); tone(750, 0.2, 'triangle', 0.1, 375); },
    saw: () => tone(1400, 0.35, 'sawtooth', 0.05, 1600),
    check: () => [76, 83].forEach((m, i) => tone(mtof(m), 0.18, 'triangle', 0.15, null, ctx.currentTime + i * 0.09)),
    click: () => tone(700, 0.05, 'square', 0.06),
    // stomach drop: a sine falling from 110Hz to 28Hz
    drop: () => { tone(110, 0.4, 'sine', 0.6, 28); noise(0.25, 0.05, 0, sfxBus, 120); },
    // cold steel: a narrow band of noise and two detuned high tones
    shing: () => { const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 18; g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + 0.13); tone(1400, 0.08, 'square', 0.03); tone(1485, 0.08, 'square', 0.03); },
    // a great bronze bell: inharmonic partials with long tails
    toll: () => { const f = 98; [[0.5, 0.5, 6], [1, 0.35, 5], [1.19, 0.2, 3.5], [1.5, 0.16, 3], [2, 0.12, 2.6], [2.52, 0.08, 2], [3.01, 0.06, 1.4]].forEach(([r, v, d]) => tone(f * r, d, 'sine', v)); noise(0.25, 0.12, 0, sfxBus, 1500); },
    // the mourners' hum: a low minor drone that swells and dies
    chant: () => { const t = ctx.currentTime; [[110, 0.05], [130.8, 0.035], [164.8, 0.03], [55, 0.06]].forEach(([f, v]) => { const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.006); lp.type = 'lowpass'; lp.frequency.value = 520; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.5); g.gain.linearRampToValueAtTime(0.0001, t + 2.2); o.connect(lp); lp.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 2.3); }); },
    gust: () => { noise(1.4, 0.18, 0, sfxBus, 300); tone(180, 1.2, 'sine', 0.05, 90); },
    beat: () => { tone(62, 0.16, 'sine', 0.55, 38); tone(56, 0.2, 'sine', 0.42, 34, ctx.currentTime + 0.17); },
    stinger: () => { noise(1.1, 0.22, 0, sfxBus, 180); tone(1180, 0.9, 'sawtooth', 0.045, 1120); tone(1243, 0.9, 'sawtooth', 0.045, 1190); tone(72, 1.2, 'sine', 0.5, 28); },
    whisper: () => { noise(0.7, 0.06, 0, sfxBus, 3500); noise(0.5, 0.05, ctx.currentTime + 0.25, sfxBus, 4200); },
    lie: () => [64, 63, 62].forEach((m, i) => tone(mtof(m), 0.15, 'square', 0.08, null, ctx.currentTime + i * 0.12)),
  };
  function scrape(pan, open) {
    if (!sfxOn || !ctx) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
    s.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = 900 + Math.random() * 500; bp.Q.value = 2;
    lp.type = 'lowpass'; lp.frequency.value = open ? 3500 : 420; p.pan.value = Math.max(-1, Math.min(1, pan));
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(open ? 0.22 : 0.3, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    s.connect(bp); bp.connect(lp); lp.connect(g); g.connect(p); p.connect(sfxBus); s.start(t); s.stop(t + 0.5);
  }
  function sfx(name) { if (!sfxOn || !ctx) return; try { FX[name] && FX[name](); } catch (e) {} }

  // ---- music ----
  // dark, slow and minor: a pulse of bass, a cold arpeggio, a lonely lead
  const SONGS = {
    menu: { bpm: 76, lead: 'triangle', kick: false, hat: false, bass: [45, 41, 43, 40], chords: [[57, 60, 64], [53, 57, 60], [55, 58, 62], [52, 56, 59]],
      mel: [69, 0, 0, 72, 71, 0, 0, 0, 68, 0, 0, 0, 69, 0, 64, 0, 65, 0, 0, 69, 68, 0, 0, 0, 64, 0, 0, 0, 0, 0, 0, 0] },
    game: { bpm: 104, lead: 'triangle', kick: true, hat: true, bass: [45, 45, 41, 40], chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 56, 59]],
      mel: [69, 0, 72, 0, 76, 0, 75, 0, 72, 0, 71, 0, 69, 0, 68, 0, 65, 0, 69, 0, 72, 0, 71, 0, 68, 0, 64, 0, 68, 0, 71, 0] },
    rite: { bpm: 48, lead: 'sine', kick: false, hat: false, bass: [36, 36, 34, 35], chords: [[48, 51, 55], [48, 51, 55], [46, 50, 53], [47, 50, 55]],
      mel: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 67, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 66, 0, 0, 0] },
    maze: { bpm: 56, lead: 'sine', kick: false, hat: false, bass: [38, 38, 37, 38], chords: [[50, 53, 56], [50, 53, 56], [49, 52, 56], [50, 53, 57]],
      mel: [0, 0, 0, 0, 0, 0, 0, 0, 74, 0, 0, 0, 73, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 77, 0, 0, 0, 76, 0, 0, 0] },
  };
  function schedule() {
    if (!ctx || !song) return;
    const s = SONGS[song], spb = 60 / s.bpm / 2;
    while (nextT < ctx.currentTime + 0.15) {
      const bar = Math.floor(step / 8) % 4, i = step % 32;
      if (step % 8 === 0) tone(mtof(s.bass[bar] - 12), spb * 7, 'triangle', 0.42, null, nextT, musicBus);
      if (step % 4 === 2 && s.kick) tone(mtof(s.bass[bar] - 12), spb * 1.2, 'sine', 0.3, null, nextT, musicBus);
      const ch = s.chords[bar]; tone(mtof(ch[step % 3]), spb * 1.4, 'sine', 0.05, null, nextT, musicBus);
      if (s.mel[i]) tone(mtof(s.mel[i]), spb * 3, s.lead, 0.09, null, nextT, musicBus);
      if (s.kick && step % 8 === 0) tone(90, 0.18, 'sine', 0.45, 40, nextT, musicBus);
      if (s.hat && step % 2 === 1) noise(0.03, 0.04, nextT, musicBus, 7000);
      nextT += spb; step++;
    }
  }
  function startLoop() { if (!ctx) return; clearInterval(timer); step = 0; nextT = ctx.currentTime + 0.05; timer = setInterval(schedule, 30); }
  function music(name) { if (song === name) return; song = name; if (ctx) startLoop(); }
  function setSfx(v) { sfxOn = v; }
  function setMusic(v) { musicOn = v; if (musicBus) musicBus.gain.value = v ? 0.2 : 0; }
  return { init, sfx, scrape, music, setSfx, setMusic };
})();
