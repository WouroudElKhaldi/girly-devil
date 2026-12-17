import { gsap } from 'gsap';
import { Sound } from './audio.js';
import { Avatar } from './avatar.js';
import { Themes } from './themes.js';
import { WORLDS, levelCount, getLevel, dayIndex, newGauntlet } from './levels.js';
import { Store, defaultSave } from './store.js';
import * as Cloud from './cloud.js';
import { Game, DIFFS, VW, VH, setViewWidth, setViewHeight } from './game.js';

const $ = s => document.querySelector(s);
const stage = $('#stage'), canvas = $('#game'), ctx = canvas.getContext('2d');
const screens = $('#screens');
let K = 1, view = null, mode = 'story', worldIdx = 0, previews = [];
// the 3D labyrinth is loaded on demand (three.js is big)
let Maze = null;
async function loadMaze() {
  if (Maze) return Maze;
  const { createMaze } = await import('./maze3d.js');
  Maze = createMaze($('#maze3d'), $('#maze-fx'), { ...Game.hooks, lost: () => { if (view === null) pause(true); } }, Game.input);
  if (import.meta.env.DEV) window.__maze = Maze;
  resize(); return Maze;
}
let Rite = null;
async function loadRite() {
  if (Rite) return Rite;
  const { createRite } = await import('./rites3d.js');
  Rite = createRite($('#rite3d'), $('#maze-fx'), { ...Game.hooks, lost: () => { if (view === null) pause(true); } }, Game.input);
  if (import.meta.env.DEV) window.__rite = Rite;
  resize(); return Rite;
}
const RITES = new Set(['procession', 'bellfry']);
// the engine that is playing right now
const E = () => (mode === 'maze' && Maze ? Maze : RITES.has(mode) && Rite ? Rite : Game);
const stop3d = () => { if (Maze) Maze.stop(); if (Rite) Rite.stop(); };
let gLives = 3, gCleared = 0;
function gauntletEnd(won) {
  const st = Store.save.stats; st.gauntletBest = Math.max(st.gauntletBest || 0, gCleared); Store.persist();
  Sound.music('menu'); show('gameover', { won, rooms: gCleared, best: st.gauntletBest });
}
const MODES = {
  wayup: { title: 'Way Up', sub: 'climb before the blood rises' },
  descent: { title: 'Descent', sub: 'fall faster than the ceiling' },
  maze: { title: 'The Labyrinth', sub: 'first person · she only moves when you look away' },
  procession: { title: 'The Procession', sub: 'first person · move only when the mourners move' },
  bellfry: { title: 'The Bellfry', sub: 'first person · every toll takes the stair below you' },
  secret: { title: 'Behind the Throne', sub: 'you were not supposed to find this' },
};

// ---------- annoying narrator + dev ----------
const QUIPS = {
  generic: ['Again?', 'Did that hurt? Good.', "I'm not mad. Just disappointed.", 'Skill issue.', 'You look better dead.', 'I could watch this all night.', 'Not you falling for that.', 'I said I was fine. I lied.',
    'Oh, darling. That was almost embarrassing.', 'You saw it. You simply chose not to believe it.', 'Confidence. Such a beautiful way to die.', 'I admire your persistence. Not your judgment.',
    'The floor was perfectly honest. You weren\'t listening.', 'A moment of silence for that decision.', 'Another attempt. How wonderfully predictable.', 'You have a remarkable talent for disappointing gravity.',
    'I left you an opening. You brought enthusiasm instead.', 'Do take your time. The grave isn\'t going anywhere.', 'A little less confidence. A little more observation.', 'Some floors crumble. Others simply lose patience.'],
  mirror: ['You met yourself. It went badly.', 'Never trust a reflection.', 'She looked just like you. Worse, actually.'],
  saint: ['You jumped. She told you not to.', 'Glass cuts both ways.', 'She was harmless. You were not.'],
  taken: ['She was right behind you.', 'You looked away.', 'She likes you. That is the problem.', 'Never turn your back on a lady.'],
  pit: ['The floor was hungry.', 'Down you go.', 'Should have run.'],
  procession: ['They all turned to look at you.', 'You moved in the silence.', 'Every hood turned.'],
  strayed: ['You left the line.', 'There is no leaving the line.'],
  bump: ['You walked into it. It noticed.', 'Too close.'],
  trampled: ['The one behind you does not stop.', 'You fell behind.'],
  gaze: ['You looked.', 'It had no face. You saw it anyway.'],
  pendulum: ['Tick. Tock. Split.', 'Timing was never your gift.', 'The blade was patient. You were not.'],
  spike: ['Pointy, like my comebacks', 'They were literally glowing. How?', 'Vibe check: failed'],
  fakeDoor: ['As if.', 'Wrong door, wrong girl.', 'Never trust a door that easy.'],
  fakeCheck: ['Red flag. You ignored it.', 'That was never a checkpoint.'],
  crush: ['Flattened.', 'Heavy, like a coffin lid.', 'The ceiling sends its regards.'],
  saw: ['Sliced.', 'Should have jumped.'],
  fall: ['Fell for it. Literally.', 'Falling for me again?'],
  lava: ['Drowned in it.', 'The blood rises. You did not.'],
  echo: ['Killed by your own past. Poetic.', 'Your ghost is faster than you.', 'Old you sends regards.'],
  blade: ['Should have kept moving.', 'Off with your head.', 'Clean cut.'],
  mimic: ['That soul had teeth.', 'Greedy.', 'Not every soul wants saving.'],
  snipe: ['I saw where you were landing.', 'Predictable.', 'You always jump the same way.'],
  chase: ['You cannot outrun me.', 'Caught you.'],
};
// lines that react to how you are dying, not just that you died
const CONTEXT = {
  quick: ['That was fast. Even for you.', 'Two seconds. A personal best.', 'Already?'],
  nearExit: ["The exit was right there. Wasn't it lovely?", 'You were so close. I almost felt something.', 'You could touch it. That is the cruel part.'],
  3: ['Same mistake. I see a pattern.', 'You keep making the same mistake. I keep enjoying it.'],
  5: ['You are beginning to bore me, darling.', 'Perhaps the problem is not the floor.'],
  10: ['Ten. Have you considered that you are the trap?', 'I would offer you another chance, but you seem to have plenty.'],
  20: ['Twenty. I am writing this down.', 'At this point the floor feels sorry for you.'],
};
const DEV = [
  'Working as intended. Probably.', "That's not a bug. That's a feature with personality.", 'Please stop finding things I haven\'t implemented.', 'The collision box is innocent.',
  'Your feedback has been received and ignored.', 'I am beginning to think you enjoy dying.', 'The QA department has been replaced.', 'Have you considered trying the other direction?',
  'I tested this level once. It was fine.', 'Have you tried… not dying?', "Fun fact: this level is beatable. I think.",
  'My mom beat this level on her first try.', "I'm adding more spikes while you read this.", 'Pro tip: the door is the goal',
  "I could make this easier. I won't.", 'Commit: "fixed player being too good"', 'The real trap was the friends we made along the way',
  "Don't worry, the next part is worse.", 'You died in a very creative way. Noted for v2.', 'Is your keyboard ok?',
  'I put a secret in this level. It is more spikes.', "Error 404: skill not found", 'Achievement unlocked: Professional Faller',
  'I can see your death count. Everyone can.', 'Want a hint? Me too.', 'Bug report: the player keeps dying. Status: wontfix.',
];
const pick = a => a[Math.floor(Math.random() * a.length)];
let bubbleTimer;
function say(text) {
  const b = $('#bubble'); $('#bubble-text').textContent = text;
  b.classList.add('show');
  gsap.fromTo(b, { y: -8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out' });
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => b.classList.remove('show'), 2800);
}
function devToast(text, big) {
  const el = document.createElement('div'); el.className = 'dev-toast' + (big ? ' big' : '');
  el.innerHTML = `<b> Dev:</b> ${text}`; stage.appendChild(el);
  gsap.timeline({ onComplete: () => el.remove() })
    .fromTo(el, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: 'power3.out' })
    .to(el, { x: 40, opacity: 0, duration: 0.3, ease: 'power2.in' }, big ? '+=3.2' : '+=2.4');
}

Game.hooks.say = say;
Game.hooks.fake = () => {
  const el = document.createElement('div'); el.className = 'level-card fake';
  el.innerHTML = '<div class="done-badge" style="align-self:center;display:inline-block">Level completed</div><div class="lc-num">Escaped</div><div class="lc-name">well done</div>';
  stage.appendChild(el);
  gsap.timeline({ onComplete: () => el.remove() })
    .fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3 })
    .add(() => { el.querySelector('.lc-num').textContent = 'Just kidding'; el.querySelector('.lc-name').textContent = 'keep going'; }, '+=1')
    .to(el, { opacity: 0, duration: 0.4 }, '+=0.7');
};
Game.hooks.dev = (t, big) => devToast(t, big);
Game.hooks.death = (n, cause, info = {}) => {
  const st = Store.save.stats; st.deaths++; st.causes = st.causes || {}; st.causes[cause] = (st.causes[cause] || 0) + 1; Store.persist();
  if (mode === 'gauntlet') {
    gLives--;
    if (gLives <= 0) { setTimeout(() => { Game.stop(); gauntletEnd(false); }, 650); say(pick(['That was your last attempt.', 'And that is that.', 'Out of lives. Out of luck.'])); return; }
    say(`${gLives} ${gLives === 1 ? 'life' : 'lives'} left.`);
  } else if (info.nearExit && Math.random() < 0.7) say(pick(CONTEXT.nearExit));
  else if (info.quick && n > 1 && Math.random() < 0.6) say(pick(CONTEXT.quick));
  else if (CONTEXT[n]) say(pick(CONTEXT[n]));
  else if (n === 1 || Math.random() < 0.5) say(pick(Math.random() < 0.6 && QUIPS[cause] ? QUIPS[cause] : QUIPS.generic));
  if (n >= 3 && Math.random() < 0.35) setTimeout(() => devToast(pick(DEV)), 500);
  if (n === 10 || n === 25 || n === 50) setTimeout(() => devToast(`${n} deaths?! I'm framing this.`, true), 400);
  gsap.fromTo('#hud-deaths', { color: '#ff2a3a' }, { color: '#e9e2e4', duration: 0.8 });
};
Game.hooks.hud = h => {
  if (!h) return;
  $('#hud-level').textContent = mode === 'gauntlet' ? `${h.name} · ${gLives} ${gLives === 1 ? 'life' : 'lives'}` : h.name; $('#hud-deaths').textContent = `${h.deaths} deaths`;
  $('#hud-time').textContent = h.time.toFixed(1) + 's'; $('#hud-hearts').textContent = `${h.hearts}/${h.total} souls`;
  $('#hud-mood').classList.toggle('hidden', !h.mood);
  const st = $('#hud-stamina'); st.classList.toggle('hidden', h.stamina === undefined); if (h.stamina !== undefined) st.firstElementChild.style.width = Math.round(h.stamina * 100) + '%';
};
Game.hooks.win = r => {
  if (r.mode === 'gauntlet') {
    gCleared = r.index + 1;
    if (gCleared >= 10) setTimeout(() => { Game.stop(); gauntletEnd(true); }, 350);
    else setTimeout(() => play(r.index + 1), 350);
    return;
  }
  const count = levelCount(r.mode);
  const res = Store.record(r, count);
  justDone = { mode: r.mode, index: r.index };
  setTimeout(() => show('complete', { ...r, ...res, count }), 350);
  if (!Store.user.guest) {
    const id = boardId(r.mode, r.index);
    Cloud.submitRun({ name: Store.user.name.slice(0, 24), level_id: id, diff: r.diff, time_ms: Math.round(r.time * 1000), deaths: r.deaths, path: r.path })
      .catch(() => {}).finally(() => fillBoard(id, r.diff));
  } else fillBoard(boardId(r.mode, r.index), r.diff);
};
// the secret: Her Throne (story 10-10) cleared on any difficulty opens the Developer's Room
const roomOpen = () => ['easy', 'medium', 'hard'].some(d => Store.save.progress.story[d].best[99]);
Game.hooks.secret = () => {
  const st = Store.save.stats; st.secret = true; Store.persist();
  setTimeout(() => { Game.screenOff(); Sound.sfx('thud'); }, 900);
  setTimeout(() => { Themes.set(Store.save.theme); show('ending'); }, 2200);
};
const END_LINES = () => [
  '> build girly_devil --final',
  `> ${WORLDS.length * 10} levels. 3 rites. 1 labyrinth. 0 mercy.`,
  `> player.deaths = ${Store.save.stats.deaths}`,
  '> player.status = "still here"',
  '> dev.status = "not supposed to be here either"',
  '> she.status = "watching"',
];
function runEnding() {
  const el = $('#term'); if (!el) return;
  let line = 0, ch = 0, text = '';
  const lines = END_LINES();
  const tick = () => {
    if (view !== 'ending') return;
    if (line >= lines.length) { setTimeout(() => { const q = $('.end-q'); if (!q) return; el.classList.add('fade'); q.classList.remove('hidden'); gsap.fromTo('.end-q h1', { opacity: 0, letterSpacing: '1em' }, { opacity: 1, letterSpacing: '.2em', duration: 2.2, ease: 'power2.out' }); gsap.fromTo('.end-q .row', { opacity: 0 }, { opacity: 1, delay: 1.8, duration: 0.8 }); Sound.sfx('toll'); }, 900); return; }
    const L = lines[line];
    if (ch <= L.length) { el.innerHTML = esc(text + L.slice(0, ch)) + '<i class="caret"></i>'; ch++; setTimeout(tick, 28 + Math.random() * 40); }
    else { text += L + '\n'; line++; ch = 0; Sound.sfx('land'); setTimeout(tick, 520); }
  };
  setTimeout(tick, 600);
}
// leaderboards live per level and difficulty. Gauntlet rooms are random, so they get no board.
const boardId = (m, i) => `${m}:${i}`;
async function fillBoard(id, diff) {
  const rows = await Cloud.topRuns(id, diff, 5).catch(() => null);
  const el = document.querySelector('#board'); if (!el) return;
  if (!rows) { el.innerHTML = `<div class="small">${Store.user.guest ? 'The ledger is sealed. Sign in to be remembered.' : 'The ledger is not open yet.'}</div>`; return; }
  if (Store.user.guest && !rows.length) { el.innerHTML = '<div class="small">No names yet. Sign in to be the first.</div>'; return; }
  el.innerHTML = rows.length ? rows.map((x, i) => `<div class="brow ${x.name === Store.user.name ? 'me' : ''}"><span>${['I', 'II', 'III', 'IV', 'V'][i]}</span><b>${esc(x.name)}</b><em>${fmt(x.time_ms / 1000)}</em><small>${x.deaths} ☠</small></div>`).join('') : '<div class="small">No names yet. Be the first one she remembers.</div>';
  gsap.from('#board .brow', { opacity: 0, x: -10, stagger: 0.05, duration: 0.3 });
};

// ---------- layout ----------
const coarse = matchMedia('(pointer: coarse)').matches;
let laidOut = '';
// Levels are made for a wide screen, so a level always gets one. The menus also fit an upright phone ("tall"),
// and on a phone held sideways ("short") the words are made bigger so they stay readable.
function resize(force) {
  const W = innerWidth, H = innerHeight, playing = E().active;
  const tall = H > W && !playing, short = coarse && !tall && H < 560;
  const key = [W, H, tall, short, playing, devicePixelRatio].join();
  if (key === laidOut && !force) return;
  laidOut = key;
  stage.classList.toggle('tall', tall); stage.classList.toggle('short', short);
  // A phone held sideways sees less of the level, so the character is big enough to see.
  const zoom = short && playing;
  setViewHeight(zoom ? 260 : 544);
  setViewWidth(tall || zoom ? Math.round(VH * W / H) : Math.round(Math.max(720, Math.min(1400, VH * W / H))));
  const s = Math.min(W / VW, H / VH), dpr = Math.min(devicePixelRatio || 1, 2);
  // Words and buttons keep their size when a level is zoomed in.
  const font = tall ? Math.min(18, Math.max(13, W / 26)) : short ? Math.max(16 * Math.min(W / 720, H / 544), 13) : 16 * s;
  stage.style.width = VW * s + 'px'; stage.style.height = VH * s + 'px'; stage.style.fontSize = font + 'px';
  canvas.style.width = VW * s + 'px'; canvas.style.height = VH * s + 'px';
  canvas.width = Math.round(VW * s * dpr); canvas.height = Math.round(VH * s * dpr);
  K = s * dpr; Game.markDirty();
  for (const id of ['#maze3d', '#rite3d']) { const mz = $(id); mz.style.width = VW * s + 'px'; mz.style.height = VH * s + 'px'; }
  if (Maze) Maze.resize(Math.round(VW * s), Math.round(VH * s), dpr);
  if (Rite) Rite.resize(Math.round(VW * s), Math.round(VH * s), dpr);
  turnCheck();
}
addEventListener('resize', () => resize());

// An upright phone in a level: ask to turn it, and hold the level still until it is turned.
let turnHeld = false;
function turnCheck() {
  const need = coarse && innerHeight > innerWidth && E().active;
  $('#turn').classList.toggle('hidden', !need);
  if (need && !turnHeld && view === null) { turnHeld = true; E().pause(true); }
  else if (!need && turnHeld) { turnHeld = false; if (view === null) E().pause(false); }
}
// On a phone a level goes full screen, turned sideways where the browser allows it (Android; not iPhone Safari).
function goFull() {
  if (!coarse || document.fullscreenElement || !document.fullscreenEnabled) return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
    .catch(() => {});
}

// ---------- input ----------
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump' };
function press(k, down) {
  const i = Game.input;
  if (k === 'jump') { if (down && !i.jump) i.jumpBuf = 0.13; i.jump = down; } else i[k] = down;
}
addEventListener('keydown', e => {
  Sound.init();
  if (e.target.tagName === 'INPUT') return;
  if (KEYS[e.code]) { press(KEYS[e.code], true); e.preventDefault(); }
  if (E().active && view === null) {
    if (e.code === 'KeyR') E().restart();
    if (e.code === 'Escape' || e.code === 'KeyP') pause(true);
  } else if (view === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) pause(false);
});
addEventListener('keyup', e => { if (KEYS[e.code]) press(KEYS[e.code], false); });
addEventListener('blur', () => { Game.input.left = Game.input.right = Game.input.jump = false; });
// Left and right share one pad: slide the thumb across it to change direction without lifting it.
const pad = $('#touch .t-left'), padKeys = [...pad.querySelectorAll('[data-key]')];
let padFinger = null;
function padAt(x) {
  const r = pad.getBoundingClientRect(), k = x < r.left + r.width / 2 ? 'left' : 'right';
  for (const b of padKeys) { const on = b.dataset.key === k; b.classList.toggle('on', on); press(b.dataset.key, on); }
}
function padUp() { padFinger = null; for (const b of padKeys) { b.classList.remove('on'); press(b.dataset.key, false); } }
pad.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); padFinger = e.pointerId; pad.setPointerCapture(e.pointerId); padAt(e.clientX); });
pad.addEventListener('pointermove', e => { if (e.pointerId === padFinger) padAt(e.clientX); });
for (const ev of ['pointerup', 'pointercancel']) pad.addEventListener(ev, e => { if (e.pointerId === padFinger) padUp(); });
const jumpBtn = $('#touch [data-key="jump"]');
jumpBtn.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); jumpBtn.setPointerCapture(e.pointerId); jumpBtn.classList.add('on'); press('jump', true); });
for (const ev of ['pointerup', 'pointercancel']) jumpBtn.addEventListener(ev, () => { jumpBtn.classList.remove('on'); press('jump', false); });
document.body.classList.toggle('touch', coarse);
$('#turn [data-turn="menu"]').addEventListener('click', () => { Sound.init(); turnHeld = false; toMenu(); });
// The buttons only show while a level is being played: on menus they would only cover things.
function syncTouch() {
  const on = coarse && E().active && view === null;
  $('#touch').classList.toggle('hidden', !on);
  if (!on) { padUp(); jumpBtn.classList.remove('on'); press('jump', false); }
}

// ---------- screens ----------
const diffPills = () => `<div class="row diff-pills center">${Object.values(DIFFS).map(d => `<button data-act="diff" data-v="${d.id}" class="${Store.save.difficulty === d.id ? 'on' : ''}">${d.name}</button>`).join('')}</div>`;
const fmt = t => t == null ? '–' : t < 60 ? t.toFixed(1) + 's' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const locked = n => n > Store.totalHearts();

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII'];
const SOUL = '<i class="soul"></i>';
const authCard = (title, sub, body) => `<div class="dim"><div class="panel auth col">
      <div class="brand">Girly Devil</div>
      <h2>${title}</h2>${sub ? `<div class="small">${sub}</div>` : ''}${body}</div></div>`;

// winding roads (percent of the map area)
const WORLD_PTS = [[5, 80], [12, 58], [20, 76], [28, 52], [36, 72], [44, 44], [52, 66], [60, 40], [68, 62], [76, 36], [83, 60], [89, 34], [95, 14]];
const LEVEL_PTS = [[6, 74], [16, 52], [27, 70], [37, 44], [48, 62], [58, 36], [68, 56], [78, 32], [87, 52], [94, 24]];
let justDone = null; // { mode, index } of the level just cleared, for the stamp animation
function roadSegs(pts) {
  // Catmull-Rom -> cubic beziers, one per segment so finished stretches can light up
  const P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  return pts.slice(0, -1).map((a, i) => {
    const [p0, p1, p2, p3] = [P(i - 1), a, P(i + 1), P(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return `M${p1} C${c1} ${c2} ${p2}`;
  });
}
function mapScreen({ title, back, sub, pts, nodes }) {
  // Upright, the road runs down the screen instead of across it, and scrolls when it is long.
  const tall = stage.classList.contains('tall');
  if (tall) {
    const ys = pts.map(p => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
    pts = pts.map(([x, y]) => [26 + ((y - lo) / (hi - lo || 1)) * 48, 4 + ((x - 5) / 90) * 92]);
  }
  const segs = roadSegs(pts);
  const inH = tall ? ` style="height:${nodes.length * 4.6}em"` : '';
  const firstOpen = nodes.findIndex(n => n.state !== 'done');
  return `<div class="map-screen">
    <header class="map-head stagger"><button class="back" data-act="${back}">‹ Back</button>
      <div class="mh-title"><h2>${title}</h2><div class="small">${sub}</div></div>${diffPills()}</header>
    <div class="map"><div class="map-in"${inH}>
      <svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none">
        ${segs.map((d, i) => `<path d="${d}" class="${nodes[i].state === 'done' && nodes[i + 1].state === 'done' ? 'lit' : nodes[i].state === 'done' ? 'half' : ''}"/>`).join('')}
      </svg>
      ${nodes.map((n, k) => `<button class="node stagger ${n.state} ${k === firstOpen ? 'next' : ''} ${n.boss ? 'boss' : ''}" data-act="${n.act}" data-v="${n.v}" ${n.idx !== undefined ? `data-idx="${n.idx}"` : ''} style="left:${pts[k][0]}%;top:${pts[k][1]}%" data-side="${pts[k][0] > 50 ? 'r' : 'l'}">
        <span class="gate"><b>${n.num}</b>${n.state === 'done' ? '<i class="seal">✓</i>' : ''}</span>
        <span class="lab"><span class="nm">${esc(n.name)}</span>${n.info ? `<span class="inf">${n.info}</span>` : ''}${n.desc ? `<span class="dsc">${esc(n.desc)}</span>` : ''}</span>
      </button>`).join('')}
    </div></div></div>`;
}

const SCREENS = {
  login: () => {
    const reg = loginTab === 'register';
    return authCard(reg ? 'Create account' : 'Sign in', reg ? 'Your progress follows you. So do I.' : 'Welcome back to the pit.', Store.cloud ? `
      <div class="tabs"><button data-act="tab" data-v="login" class="${reg ? '' : 'on'}">Sign in</button><button data-act="tab" data-v="register" class="${reg ? 'on' : ''}">Sign up</button></div>
      ${reg ? '<label class="lbl">Player name<input class="field" id="f-name" maxlength="16" autocomplete="nickname"></label>' : ''}
      <label class="lbl">Email<input class="field" id="f-email" type="email" autocomplete="email" value="${esc(pendingEmail)}"></label>
      <label class="lbl">Password<input class="field" id="f-pass" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}"></label>
      <div class="err" id="f-err"></div>
      <button class="btn primary" data-act="auth">${reg ? 'Create account' : 'Sign in'}</button>
      <div class="sep"><span>or</span></div>
      <button class="btn" data-act="guest">Play as guest</button>` : `
      <div class="small">Accounts are offline right now. Guest progress is saved in this browser.</div>
      <button class="btn primary" data-act="guest">Play as guest</button>`);
  },
  verify: () => authCard('Check your inbox', `We sent a verification link to <b>${esc(pendingEmail)}</b>. Open it and this screen continues by itself.`, `
      <div class="err" id="f-err"></div>
      <button class="btn primary" data-act="checkVerify">I verified it</button>
      <div class="row"><button class="btn" data-act="resend">Resend email</button><button class="btn" data-act="toLogin">Back</button></div>`),
  forgot: () => authCard('Reset password', 'Enter your email and we send a reset link.', `
      <label class="lbl">Email<input class="field" id="f-email" type="email" autocomplete="email" value="${esc(pendingEmail)}"></label>
      <div class="err" id="f-err"></div>
      <button class="btn primary" data-act="sendForgot">Send reset link</button><button class="btn" data-act="toLogin">Back</button>`),
  reset: () => authCard('New password', 'Stronger than your trust in my floors.', `
      <label class="lbl">New password<input class="field" id="f-pass" type="password" autocomplete="new-password"></label>
      <div class="err" id="f-err"></div>
      <button class="btn primary" data-act="savePassword">Save password</button>`),
  menu: () => `
    <div class="title-screen">
      <div class="ts-left">
        <h1 class="logo stagger">Girly Devil</h1>
        <div class="tagline stagger">Every floor is a lie.</div>
        <nav class="mcards">
          <button class="mcard feat stagger" data-act="worlds"><small>The campaign</small><span>Story</span><em>${WORLDS.length * 10} levels · 13 realms</em>${bar('story', WORLDS.length * 10)}</button>
          <button class="mcard stagger" data-act="mode" data-v="maze"><small>First person <b>3D</b></small><span>The Labyrinth</span><em>don't look away</em>${bar('maze', 10)}</button>
          <button class="mcard stagger" data-act="mode" data-v="procession"><small>First person <b>3D</b></small><span>The Procession</span><em>move when they move</em>${bar('procession', 5)}</button>
          <button class="mcard stagger" data-act="mode" data-v="bellfry"><small>First person <b>3D</b></small><span>The Bellfry</span><em>outclimb the bell</em>${bar('bellfry', 5)}</button>
          <button class="mcard stagger" data-act="mode" data-v="wayup"><small>Trial</small><span>Way Up</span><em>climb or drown</em>${bar('wayup', levelCount('wayup'))}</button>
          <button class="mcard stagger" data-act="mode" data-v="descent"><small>Trial</small><span>Descent</span><em>fall or be crushed</em>${bar('descent', 10)}</button>
          <button class="mcard stagger" data-act="gauntlet"><small>Trial</small><span>The Last Attempt</span><em>3 lives · 10 rooms</em><i class="mbar txt">best ${Store.save.stats.gauntletBest || 0} / 10</i></button>
          <button class="mcard stagger" data-act="daily"><small>Every day</small><span>Daily Curse</span><em>one level, one day</em><i class="mbar txt">${dailyDone() ? 'broken today' : 'unbroken'}</i></button>
        </nav>
        <nav class="menu-sub stagger">
          <button data-act="wardrobe">Character</button><button data-act="themes">Realms</button><button data-act="archive">Archive</button><button data-act="settings">Settings</button>${roomOpen() ? '<button class="secret-link" data-act="secret">The Room</button>' : ''}
          <button data-act="logout">${Store.user.guest ? 'Exit guest' : 'Sign out'}</button>
        </nav>
        <div class="stagger">${diffPills()}</div>
      </div>
      <div class="ts-right">
        <canvas class="preview" data-preview data-big width="360" height="460"></canvas>
        <div class="who"><b>${esc(Store.user.name)}</b><span>${SOUL} ${Store.totalHearts()} souls</span><span>${Store.save.stats.deaths} deaths</span></div>
      </div>
    </div>`,
  worlds: () => {
    const p = Store.save.progress.story[Store.save.difficulty];
    const cleared = i => Object.keys(p.best).filter(k => Math.floor(k / 10) === i).length;
    const total = Object.keys(p.best).length;
    return mapScreen({
      title: 'The Descent', back: 'menu', sub: `${total} / ${WORLDS.length * 10} levels completed`, pts: WORLD_PTS,
      nodes: WORLDS.map((w, i) => { const n = cleared(i); return { act: 'world', v: i, num: ROMAN[i], name: w.name, info: n === 10 ? 'Completed' : `${n} / 10`, desc: w.desc, state: n === 10 ? 'done' : n > 0 ? 'started' : '', boss: w.id === 'chaos' || i === WORLDS.length - 1 }; }),
    });
  },
  levels: () => {
    const p = Store.save.progress[mode][Store.save.difficulty];
    const story = mode === 'story', n = story ? 10 : levelCount(mode), base = story ? worldIdx * 10 : 0;
    const nodes = [];
    for (let j = 0; j < n; j++) {
      const i = base + j, def = getLevel(mode, i), b = p.best[i];
      nodes.push({ act: 'play', v: i, num: j + 1, name: def.name, info: b ? `Completed · ${fmt(b.time)}` : '', desc: b ? `${b.deaths} deaths${b.hearts ? ' · soul taken' : ''}` : '', state: b ? 'done' : '', boss: j === n - 1, idx: i });
    }
    const done = nodes.filter(x => x.state).length;
    return mapScreen({
      title: story ? `${ROMAN[worldIdx]} · ${WORLDS[worldIdx].name}` : MODES[mode].title, back: story ? 'worlds' : 'menu',
      sub: `${done} / ${n} completed · ${story ? WORLDS[worldIdx].desc : MODES[mode].sub}`, pts: n === 5 ? [0, 2, 5, 7, 9].map(k => LEVEL_PTS[k]) : LEVEL_PTS, nodes,
    });
  },
  wardrobe: () => {
    const a = Avatar.sanitize(Store.save.avatar), O = Avatar.O, H = Store.totalHearts();
    const sw = (key, cols) => `<div class="swatches">${cols.map((c, i) => `<button class="sw ${a[key] === i ? 'on' : ''}" style="background:${c}" data-act="av" data-k="${key}" data-v="${i}"></button>`).join('')}</div>`;
    const ch = (key, list) => `<div class="chips">${list.map(([id, nm, need]) => { const lk = need && need > H; return `<button class="chip ${a[key] === id ? 'on' : ''} ${lk ? 'locked' : ''}" data-act="av" data-k="${key}" data-v="${id}" ${lk ? 'disabled' : ''}>${nm}${lk ? ` <small>${need} ${SOUL}</small>` : ''}</button>`; }).join('')}</div>`;
    return `<div class="dim"><div class="panel wide"><button class="close" data-act="menu">✕</button>
      <h2>Character <span class="tag">${SOUL} ${H} souls unlock more</span></h2>
      <div class="wardrobe">
        <div class="col"><canvas class="preview" data-preview data-big width="320" height="420"></canvas>
          <div class="row"><button class="btn" data-act="random">Randomize</button><button class="btn primary" data-act="menu">Done</button></div></div>
        <div class="opts">
          <h3>Body</h3><div class="chips"><button class="chip ${a.gender === 'girl' ? 'on' : ''}" data-act="gender" data-v="girl">Girl</button><button class="chip ${a.gender === 'boy' ? 'on' : ''}" data-act="gender" data-v="boy">Boy</button></div>
          <h3>Hair</h3>${ch('hair', O.hair)}${sw('hairColor', O.hairColors)}
          <h3>Eyes</h3>${sw('eye', O.eyeColors)}
          <h3>Outfit</h3>${ch('outfit', O.outfit)}${sw('outfitColor', O.colors)}
          <h3>Boots</h3>${sw('shoeColor', O.colors)}
          <h3>Head</h3>${ch('acc', O.acc)}
          <h3>Back</h3>${ch('back', O.back)}
        </div></div></div></div>`;
  },
  themes: () => {
    const c = Store.cleared();
    return `<div class="dim"><div class="panel wide"><button class="close" data-act="menu">✕</button>
      <h2>Realms</h2><div class="themes">${Themes.list.map(t => {
        const lk = t.unlock > c;
        return `<button class="theme-card stagger ${Store.save.theme === t.id ? 'on' : ''} ${lk ? 'locked' : ''}" data-act="theme" data-v="${t.id}" ${lk ? 'disabled' : ''}>
          <img src="${Themes.thumb(t.id)}" alt=""><div class="tn">${t.name}<small>${lk ? `Clear ${t.unlock} levels` : Store.save.theme === t.id ? 'Active' : 'Select'}</small></div></button>`;
      }).join('')}</div></div></div>`;
  },
  settings: () => {
    const s = Store.save.settings;
    return `<div class="dim"><div class="panel" style="width:26em"><button class="close" data-act="menu">✕</button><h2>Settings</h2>
      <label class="toggle">Sound effects <input type="checkbox" data-set="sfx" ${s.sfx ? 'checked' : ''}></label>
      <label class="toggle">Music <input type="checkbox" data-set="music" ${s.music ? 'checked' : ''}></label>
      <label class="toggle">Screen shake <input type="checkbox" data-set="shake" ${s.shake ? 'checked' : ''}></label>
      <label class="toggle">Race the best ghost <input type="checkbox" data-set="ghost" ${s.ghost !== false ? 'checked' : ''}></label>
      <h3>Controls</h3><div class="small" style="line-height:2"><span class="kbd">← →</span> <span class="kbd">A D</span> move &nbsp; <span class="kbd">Space</span> <span class="kbd">W</span> jump<br><span class="kbd">R</span> restart &nbsp; <span class="kbd">Esc</span> pause<br>Labyrinth: <span class="kbd">W A S D</span> walk &nbsp; <span class="kbd">Mouse</span> look &nbsp; <span class="kbd">Shift</span> run</div>
      <button class="btn danger" style="margin-top:1.2em" data-act="reset">Reset my progress</button></div></div>`;
  },
  pause: () => `<div class="dim"><div class="panel col" style="width:22em"><h2>Paused</h2><div class="small">${pick(['Taking a break? Weak.', 'The spikes miss you.', "I'll wait. Impatiently."])}</div>
    <button class="btn primary" data-act="resume">Resume</button><button class="btn" data-act="restart">Restart level</button><button class="btn" data-act="back">${mode === 'daily' || mode === 'gauntlet' ? 'Give up' : 'Level select'}</button><button class="btn" data-act="menu">Main menu</button></div></div>`,
  archive: () => {
    const st = Store.save.stats, causes = Object.entries(st.causes || {}).sort((a, b) => b[1] - a[1]), max = causes.length ? causes[0][1] : 1;
    return `<div class="dim"><div class="panel col" style="width:34em"><button class="close" data-act="menu">✕</button>
      <h2>Death Archive</h2><div class="archive-title">${esc(title())}</div>
      <div class="stats"><div><b>${st.deaths}</b><span>deaths</span></div><div><b>${st.wins}</b><span>escapes</span></div><div><b>${st.gauntletBest || 0}/10</b><span>last attempt</span></div></div>
      <h3>What killed you</h3>
      <div class="causes">${causes.length ? causes.slice(0, 8).map(([c, n]) => `<div class="cause"><span>${CAUSE[c] || c}</span><i style="width:${Math.max(4, n / max * 100)}%"></i><b>${n}</b></div>`).join('') : '<div class="small">Nothing yet. Give it a minute.</div>'}</div>
      <button class="btn primary" data-act="epitaph">Save your epitaph</button></div></div>`;
  },
  gameover: r => `<div class="dim"><div class="panel col" style="width:28em">
      <div class="small">The Last Attempt</div><h2 class="big-title">${r.won ? 'You survived' : 'Out of lives'}</h2>
      <div class="stats"><div><b>${r.rooms}/10</b><span>rooms</span></div><div><b>${r.best}/10</b><span>best</span></div></div>
      <div class="small">${r.won ? pick(['All ten. I am almost impressed.', 'You survived. I will not forget this.']) : pick(['Every attempt was your last. That was the point.', 'Again? Of course again.'])}</div>
      <button class="btn primary" data-act="gauntlet">${r.won ? 'Run again' : 'One more attempt'}</button><button class="btn" data-act="menu">Main menu</button></div></div>`,
  ending: () => `<div class="ending"><pre id="term" class="term"></pre>
      <div class="end-q hidden"><h1>END?</h1><div class="row"><button class="btn primary" data-act="endYes">End it</button><button class="btn" data-act="endNo">Not yet</button></div></div></div>`,
  credits: () => { const st = Store.save.stats; return `<div class="ending"><div class="credits">
      <div class="small">Girly Devil</div><h2 class="big-title">Thank you for dying.</h2>
      <div class="stats"><div><b>${st.deaths}</b><span>deaths</span></div><div><b>${st.wins}</b><span>escapes</span></div><div><b>${Store.totalHearts()}</b><span>souls</span></div></div>
      <div class="small">Written in blood by the developer. Haunted by her.<br>The room stays open. She does not sleep.</div>
      <button class="btn primary" data-act="menu">Return</button></div></div>`; },
  complete: r => {
    const rating = r.deaths === 0 ? 'Flawless' : r.deaths < 5 ? 'Ruthless' : r.deaths < 15 ? 'Survivor' : 'Stubborn';
    const hasNext = r.index + 1 < r.count;
    return `<div class="dim"><div class="panel col" style="width:28em">
      <div class="small">${r.label} · ${esc(r.name)}</div><div class="done-badge">Level completed</div><h2 class="big-title">Escaped</h2>
      <div class="rating">${rating}</div>
      <div class="stats"><div><b>${fmt(r.time)}</b><span>time${r.newBest ? ' · best' : ''}</span></div><div><b>${r.deaths}</b><span>deaths</span></div><div><b>${r.hearts}/${r.total}</b><span>souls</span></div></div>
      <div class="small">${r.deaths === 0 ? pick(['Flawless. I hate that.', 'Not a single death. How rude.']) : r.total && r.hearts === r.total ? pick(['Every soul. How greedy.', 'You took them all. I noticed.']) : r.total && !r.hearts ? pick(['You left the souls. Restraint. How dull.', 'No souls? Saving yourself for someone?']) : pick(['I let you win. Obviously.', "Beginner's luck.", 'Fine. That was almost impressive.', 'The next one is meaner. Promise.'])}</div>
      ${r.mode === 'story' && r.index === 99 ? '<button class="btn secret-door" data-act="secret">There is a door you did not see</button>' : ''}
      ${r.mode !== 'gauntlet' ? '<h3 class="board-h">The Ledger</h3><div id="board" class="board"><div class="small">Reading the ledger…</div></div>' : ''}
      ${r.mode === 'daily' ? '<div class="rating">Curse broken. A new one rises tomorrow.</div>' : hasNext ? '<button class="btn primary" data-act="next">Next level</button>' : '<div class="rating">All levels cleared. For now.</div>'}
      <div class="row"><button class="btn" data-act="retry">Retry</button><button class="btn" data-act="back">${r.mode === 'daily' ? 'Menu' : 'Levels'}</button></div></div></div>`;
  },
};
let loginTab = 'login', pendingEmail = '', verifyPoll = null;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function show(name, data) {
  view = name;
  document.querySelectorAll('.level-card').forEach(e => e.remove());
  resize();
  screens.innerHTML = SCREENS[name](data);
  previews = [...screens.querySelectorAll('[data-preview]')];
  const panel = screens.querySelector('.panel');
  if (panel) gsap.from(panel, { y: 14, opacity: 0, duration: 0.35, ease: 'power3.out' });
  const st = screens.querySelectorAll('.stagger');
  if (st.length) gsap.from(st, { x: -12, opacity: 0, duration: 0.4, stagger: 0.035, ease: 'power3.out', delay: 0.05 });
  if (name === 'levels' && justDone && justDone.mode === mode) {
    const node = screens.querySelector(`.node[data-idx="${justDone.index}"]`);
    if (node) {
      gsap.fromTo(node.querySelector('.seal'), { scale: 3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'power4.in', delay: 0.5 });
      gsap.fromTo(node.querySelector('.gate'), { boxShadow: '0 0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 2.5em .4em var(--glow)', duration: 0.4, delay: 1, yoyo: true, repeat: 1 });
    }
    justDone = null;
  }
  const eng = E(), inGame = eng.active && (name === 'pause' || name === 'complete');
  $('#hud').classList.toggle('hidden', !eng.active || name === 'complete');
  eng.pause(inGame);
  syncTouch();
  if (name === 'login') setTimeout(() => $('#f-name') && $('#f-name').focus(), 50);
  if (name === 'ending') runEnding();
}
function hideScreens() {
  view = null; previews = [];
  gsap.to(screens.children, { opacity: 0, duration: 0.15, onComplete: () => { if (view === null) screens.innerHTML = ''; } });
  $('#hud').classList.remove('hidden');
  syncTouch();
}
async function play(i) {
  goFull();
  if (mode === 'maze') {
    await loadMaze();
    if (Rite) Rite.stop(); Game.stop(); Maze.start(i, Store.save.difficulty); Sound.music('maze');
  } else if (RITES.has(mode)) {
    await loadRite();
    if (Maze) Maze.stop(); Game.stop(); Rite.start(mode, i, Store.save.difficulty); Sound.music('rite');
  } else {
    stop3d();
    Game.setAvatar(Store.save.avatar);
    Game.setGhost(null);
    Game.start(mode, i, Store.save.difficulty);
    if (Store.save.settings.ghost !== false && mode !== 'gauntlet' && mode !== 'secret') {
      const want = boardId(mode, i), diff = Store.save.difficulty;
      Cloud.bestGhost(want, diff).then(g => {
        // only race it if we are still on that level and nobody has started over since
        if (g && Game.run && boardId(Game.run.mode, Game.run.index) === want) { Game.setGhost({ name: g.name, p: g.path }); }
      }).catch(() => {});
    }
    Themes.set(Game.run.def.realm || Store.save.theme); Game.markDirty();
    Sound.music(mode === 'secret' ? 'rite' : 'game');
  }
  hideScreens();
  turnHeld = false; resize(true);
  gsap.fromTo('#hud > *', { y: -10, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.4, ease: 'power3.out' });
  levelCard(E().run.def);
}
if (import.meta.env.DEV) window.__game = Game;
// progress strip on a menu card: levels cleared on the current difficulty
const bar = (m, n) => { const c = Math.min(n, Object.keys(Store.save.progress[m][Store.save.difficulty].best).length); return `<i class="mbar"><b style="width:${(c / n) * 100}%"></b><u>${c} / ${n}</u></i>`; };
const dailyDone = () => !!Store.save.progress.daily[Store.save.difficulty].best[dayIndex()];
function levelCard(def) {
  document.querySelectorAll('.level-card').forEach(e => e.remove());
  const w = def.world !== undefined ? WORLDS[def.world] : null;
  const el = document.createElement('div'); el.className = 'level-card';
  const top = mode === 'daily' ? 'Daily Curse' : mode === 'gauntlet' ? 'The Last Attempt' : w ? w.name : MODES[mode].title;
  el.innerHTML = `<div class="lc-top">${esc(top)} · ${DIFFS[Store.save.difficulty].name}</div><div class="lc-num">${def.label}</div><div class="lc-name">${esc(def.name)}</div>`;
  stage.appendChild(el);
  gsap.timeline({ onComplete: () => el.remove() })
    .fromTo(el, { opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.12em', duration: 0.7, ease: 'power3.out' })
    .to(el, { opacity: 0, duration: 0.5, ease: 'power2.in' }, '+=0.8');
}
function toMenu() { Game.stop(); stop3d(); Themes.set(Store.save.theme); Sound.music('menu'); show('menu'); }
function pause(v) { if (v) show('pause'); else { E().pause(false); hideScreens(); } }

const ACTIONS = {
  tab: v => { loginTab = v; show('login'); },
  auth: async () => {
    const v = id => ($(id) ? $(id).value : ''), btn = screens.querySelector('[data-act="auth"]');
    pendingEmail = v('#f-email').trim();
    btn.disabled = true;
    try {
      const r = loginTab === 'login' ? await Store.login(pendingEmail, v('#f-pass')) : await Store.signUp(v('#f-name'), pendingEmail, v('#f-pass'));
      if (r === 'verify') { show('verify'); startVerifyPoll(); } else onLogin();
    } catch (e) { formError(e.message); btn.disabled = false; }
  },
  guest: () => { Store.guest(); onLogin(); },
  logout: async () => { await Store.logout(); show('login'); },
  toLogin: () => { stopVerifyPoll(); show('login'); },
  forgotForm: () => { pendingEmail = $('#f-email') ? $('#f-email').value.trim() : pendingEmail; show('forgot'); },
  sendForgot: async () => {
    pendingEmail = $('#f-email').value.trim();
    try { await Store.forgot(pendingEmail); formError('Sent! Check your inbox', true); } catch (e) { formError(e.message); }
  },
  savePassword: async () => {
    try { await Store.setPassword($('#f-pass').value); devToast('Password changed. Try not to forget this one'); const s = await Cloud.session(); if (s) { await Store.fromSession(s); onLogin(); } else show('login'); }
    catch (e) { formError(e.message); }
  },
  resend: async () => { try { await Store.resend(pendingEmail); formError('Sent again', true); } catch (e) { formError(e.message); } },
  checkVerify: async () => { if (!(await tryVerified())) formError("Not verified yet… did you click the link?"); },
  menu: () => toMenu(),
  diff: v => { Store.save.difficulty = v; Store.persist(); show(view); },
  worlds: () => { mode = 'story'; show('worlds'); },
  world: v => { worldIdx = +v; mode = 'story'; show('levels'); },
  mode: v => { mode = v; show('levels'); },
  daily: () => { mode = 'daily'; play(dayIndex()); },
  secret: () => { mode = 'secret'; play(0); },
  endYes: () => { Sound.music('menu'); show('credits'); },
  endNo: () => { toMenu(); setTimeout(() => devToast('Good. She hates being alone.', true), 600); },
  gauntlet: () => { mode = 'gauntlet'; newGauntlet(); gLives = 3; gCleared = 0; play(0); },
  archive: () => show('archive'),
  epitaph: () => epitaph(),
  play: v => play(+v),
  wardrobe: () => show('wardrobe'),
  themes: () => show('themes'),
  settings: () => show('settings'),
  theme: v => { Store.save.theme = v; Store.persist(); Themes.set(v); Game.markDirty(); show('themes'); },
  av: (v, el) => { const k = el.dataset.k; Store.save.avatar[k] = /^\d+$/.test(v) ? +v : v; Store.persist(); refreshWardrobe(); },
  gender: v => { const a = Store.save.avatar, p = Avatar.preset(v); Store.save.avatar = { ...p, skin: a.skin, eye: a.eye }; Store.persist(); refreshWardrobe(); },
  random: () => {
    const O = Avatar.O, H = Store.totalHearts(), r = a => a[Math.floor(Math.random() * a.length)];
    const ok = l => l.filter(x => !x[2] || x[2] <= H).map(x => x[0]);
    Object.assign(Store.save.avatar, { skin: r([0, 1, 2, 3, 4, 5]), hair: r(ok(O.hair)), hairColor: Math.floor(Math.random() * O.hairColors.length), eye: Math.floor(Math.random() * O.eyeColors.length), outfit: r(ok(O.outfit)), outfitColor: Math.floor(Math.random() * O.colors.length), shoeColor: Math.floor(Math.random() * O.colors.length), acc: r(ok(O.acc)), back: r(ok(O.back)) });
    Store.persist(); refreshWardrobe();
  },
  reset: () => { if (confirm('Reset ALL your progress? (Wardrobe stays)')) { const a = Store.save.avatar; Store.user.save = { ...defaultSave(), avatar: a }; Store.persist(); toMenu(); } },
  resume: () => pause(false),
  restart: () => { E().restart(); pause(false); },
  back: () => { Game.stop(); stop3d(); Themes.set(Store.save.theme); Sound.music('menu'); if (mode === 'daily' || mode === 'gauntlet') toMenu(); else show('levels'); },
  retry: () => play(E().run.index),
  next: () => { const i = E().run.index + 1; if (mode === 'story') worldIdx = Math.floor(i / 10); play(i); },
  pause: () => { if (E().active && view === null) pause(true); },
};

const CAUSE = { spike: 'Spikes', snipe: 'Predicted landings', fall: 'The void', lava: 'Rising blood', crush: 'Crushed', saw: 'Blades', blade: 'Pendulums', fakeDoor: 'False doors', fakeCheck: 'False flags', chase: 'The chaser', echo: 'Your own ghost', mimic: 'Hungry souls', saint: 'The glass saint', mirror: 'Your reflection', taken: 'Her', pit: 'Labyrinth floors', procession: 'The mourners', strayed: 'Leaving the line', bump: 'The procession', trampled: 'The procession', gaze: 'Its face', pendulum: 'Bell tower blades' };
function title() {
  const st = Store.save.stats, c = Object.entries(st.causes || {}).sort((a, b) => b[1] - a[1])[0];
  if (st.deaths > 500) return "Her Favorite Failure";
  if (st.deaths < 10) return 'The Untested';
  const k = c && c[0];
  if (k === 'taken') return 'The One She Follows';
  if (k === 'fakeDoor' || k === 'fakeCheck') return 'The Gullible';
  if (k === 'fall' || k === 'pit') return 'The Optimist';
  if (k === 'echo') return 'Haunted by Yourself';
  if (k === 'spike' || k === 'snipe') return 'The Unobservant';
  return st.deaths > 100 ? 'The Persistent' : 'The Unfortunate';
}
// a tombstone card drawn on a canvas, saved as an image
async function epitaph() {
  await document.fonts.ready;
  const W = 720, H = 1000, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), th = Themes.get(), st = Store.save.stats;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, th.sky[0]); bg.addColorStop(1, th.sky[1]); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#0d0a0c'; g.beginPath(); g.moveTo(110, H - 60); g.lineTo(110, 330); g.bezierCurveTo(110, 120, 610, 120, 610, 330); g.lineTo(610, H - 60); g.closePath(); g.fill();
  g.strokeStyle = th.accent; g.lineWidth = 3; g.stroke();
  g.textAlign = 'center'; g.fillStyle = th.accent; g.font = '64px "Pirata One", serif'; g.fillText('Here Lies', W / 2, 300);
  g.fillStyle = '#f3e9ea'; g.font = '700 44px Cinzel, serif'; g.fillText(Store.user.name.toUpperCase(), W / 2, 380);
  g.font = '600 22px Cinzel, serif'; g.fillStyle = '#b9aeb1'; g.fillText(title().toUpperCase(), W / 2, 425);
  g.fillStyle = th.accent; g.fillRect(W / 2 - 60, 460, 120, 2);
  const c = Object.entries(st.causes || {}).sort((a, b) => b[1] - a[1])[0];
  g.fillStyle = '#f3e9ea'; g.font = '700 96px Cinzel, serif'; g.fillText(String(st.deaths), W / 2, 590);
  g.font = '600 20px Cinzel, serif'; g.fillStyle = '#8f8286'; g.fillText('DEATHS', W / 2, 625);
  if (c) { g.font = 'italic 26px Georgia, serif'; g.fillStyle = '#c9bec1'; g.fillText(`Betrayed by ${(CAUSE[c[0]] || c[0]).toLowerCase()} ${c[1]} times.`, W / 2, 700); }
  g.font = 'italic 24px Georgia, serif'; g.fillStyle = '#8f8286'; g.fillText(`"${pick(['She never learned.', 'The floor lied. She believed it.', 'Persistent. Not wise.', 'Died as she lived: confidently.'])}"`, W / 2, 770);
  g.font = '40px "Pirata One", serif'; g.fillStyle = th.accent; g.fillText('Girly Devil', W / 2, H - 110);
  const a = document.createElement('a'); a.download = 'girly-devil-epitaph.png'; a.href = cv.toDataURL('image/png'); a.click();
}
function refreshWardrobe() { const sc = screens.querySelector('.opts').scrollTop; screens.innerHTML = SCREENS.wardrobe(); previews = [...screens.querySelectorAll('[data-preview]')]; screens.querySelector('.opts').scrollTop = sc; Game.setAvatar(Store.save.avatar); }

stage.addEventListener('click', e => {
  const el = e.target.closest('[data-act],[data-action]'); if (!el || el.disabled) return;
  Sound.init(); Sound.sfx('click');
  const fn = ACTIONS[el.dataset.act || el.dataset.action]; fn && fn(el.dataset.v, el);
});
stage.addEventListener('change', e => {
  const k = e.target.dataset.set; if (!k) return;
  Store.save.settings[k] = e.target.checked; Store.persist(); applySettings();
});
stage.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const act = { login: 'auth', forgot: 'sendForgot', reset: 'savePassword' }[view];
  if (act) ACTIONS[act]();
});
function formError(msg, ok) {
  const el = $('#f-err'); if (!el) return;
  el.textContent = msg; el.classList.toggle('ok', !!ok);
  if (!ok) gsap.fromTo('.panel', { x: -6 }, { x: 0, duration: 0.3, ease: 'power2.out' });
}
async function tryVerified() {
  // the verify link may have been opened in another tab; supabase shares the session through localStorage
  const s = await Cloud.session().catch(() => null);
  if (!s) return false;
  stopVerifyPoll(); await Store.fromSession(s); onLogin(); return true;
}
function startVerifyPoll() { stopVerifyPoll(); verifyPoll = setInterval(() => { if (view === 'verify') tryVerified(); else stopVerifyPoll(); }, 4000); }
function stopVerifyPoll() { clearInterval(verifyPoll); verifyPoll = null; }
function applySettings() { const s = Store.save.settings; Sound.setSfx(s.sfx); Sound.setMusic(s.music); Game.settings.shake = s.shake; Game.settings.aura = coarse; }
function onLogin() { Store.save.avatar = Avatar.sanitize(Store.save.avatar); Themes.set(Store.save.theme); Game.setAvatar(Store.save.avatar); applySettings(); Game.markDirty(); toMenu(); devToast(`Welcome${Store.user.guest ? '' : ' back'}, ${esc(Store.user.name)}. I made it harder since last time.`); }

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (Maze && Maze.active) { Maze.update(dt); Maze.render(); }
  else if (Rite && Rite.active) { Rite.update(dt); Rite.render(); }
  else { Game.update(dt); ctx.setTransform(K, 0, 0, K, 0, 0); Game.render(ctx, K, now / 1000); }
  for (const pc of previews) {
    const c = pc.getContext('2d'); c.clearRect(0, 0, pc.width, pc.height);
    const t = now / 1000, s = pc.height / 76;
    c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(pc.width / 2, pc.height - 30, 46, 7, 0, 0, 7); c.fill();
    Avatar.draw(c, Store.save.avatar, pc.width / 2, pc.height - 30, s, { t, run: 0, face: Math.sin(t * 0.6) > -0.7 ? 1 : -1, blink: (t % 3.2) < 0.12, rim: Themes.get().accent2 });
  }
  requestAnimationFrame(frame);
}

resize();
Themes.set('crimson');
requestAnimationFrame(frame);
(async () => {
  let recovering = false;
  Cloud.onAuth(async (event, s) => {
    if (event === 'PASSWORD_RECOVERY') { recovering = true; show('reset'); }
    else if (event === 'SIGNED_IN' && s && !Store.user && !recovering && view !== 'reset') { await Store.fromSession(s); onLogin(); }
  });
  const isRecovery = /type=recovery/.test(location.hash);
  if (isRecovery) { recovering = true; show('reset'); }
  else if (await Store.restore()) { onLogin(); if (/type=signup/.test(location.hash)) devToast('Email verified Welcome to the chaos.', true); }
  else show('login');
  if (location.hash.includes('access_token') || location.hash.includes('error')) history.replaceState(null, '', location.pathname + location.search);
  // dev shortcut: ?play=story:12 or ?play=wayup:0
  const qp = new URLSearchParams(location.search).get('play');
  if (qp && import.meta.env.DEV) { if (!Store.user) { Store.guest(); onLogin(); } const [m, i] = qp.split(':'); mode = m; if (m === 'gauntlet') { newGauntlet(); gLives = 3; gCleared = 0; } worldIdx = Math.floor(+i / 10); play(m === 'daily' ? dayIndex() : +i); }
  Sound.music('menu');
  // reveal only once styles + font are ready (prevents the first-load flash)
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
  Game.markDirty();
  document.body.classList.add('ready');
})();
