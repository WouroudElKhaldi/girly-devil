// Worlds of 10 levels. Each world introduces one obstacle family; difficulty rises 1 step per level.
import { HANDMADE, HAND_TOWERS } from './handmade.js';

export const WORLDS = [
  { id: 'crumble', name: 'The Rotting Floor', emoji: '', mech: 'crumble', desc: 'Floors that give way the moment you trust them', hand: { 1: 's1', 5: 's4' },
    lines: ['Keep running. The floor is hungry.', 'Every step here is borrowed.', 'Walk softly. It can hear you.'] },
  { id: 'pop', name: 'Teeth of the Earth', emoji: '', mech: 'pop', desc: 'The ground bites when you least expect it', hand: { 1: 's2', 10: 's14' },
    lines: ['Nothing hidden here. I swear on your grave.', 'The ground has teeth tonight.', 'Spikes? Where?'] },
  { id: 'door', name: 'False Doors', emoji: '', mech: 'door', desc: 'Exits that run, lie and wait for you to give up', hand: { 1: 's12', 5: 's9', 10: 's13' },
    lines: ['The door is right there. For now.', 'Every exit here has a mind of its own.', 'Go to the door. No, the other one.'] },
  { id: 'mood', name: 'Madness', emoji: '', mech: 'mood', desc: 'Left is right, right is left, and your hands are mine', hand: { 1: 's3' },
    lines: ["I'm not cruel. You're just slow.", 'Your hands belong to me now.', 'Feeling a little… reversed?'] },
  { id: 'gravity', name: 'The Inverted Chapel', emoji: '', mech: 'gravity', desc: 'Sigils that throw you to the ceiling', hand: { 1: 's6', 10: 's15' },
    lines: ['Gravity is a suggestion.', 'Pray upside down.', 'The sky is the floor now.'] },
  { id: 'saw', name: 'The Bloodmill', emoji: '', mech: 'saw', desc: 'Spinning, rolling and flying blades', hand: { 1: 's8' },
    lines: ["Don't jump into the blade. Seriously.", 'Sorry. Not sorry.', 'Things are about to get… cutting.'] },
  { id: 'crush', name: 'The Weight', emoji: '', mech: 'crush', desc: 'Stone falls from above. It never misses twice.', hand: { 1: 's5' },
    lines: ['Look up. Too late.', 'Heavy, like a coffin lid.', 'Keep running and nobody gets flattened.'] },
  { id: 'ghost', name: 'The Haunting', emoji: '', mech: 'ghost', desc: "Floors that aren't there, walls that are", hand: { 1: 's7', 10: 's10' },
    lines: ["Don't trust what you see. Trust me.", 'The floor was here. Was.', 'Something invisible is holding you up. For now.'] },
  { id: 'quiz', name: 'The Riddle Crypt', emoji: '', mech: 'quiz', desc: 'Answer right… or answer like the devil', hand: {},
    lines: [] },
  { id: 'chaos', name: 'Her Throne', emoji: '', mech: 'chaos', desc: 'Everything at once. She is watching.', hand: { 1: 's11' },
    lines: ['Final realm. I am perfectly calm.', 'Everything, everywhere, all at once.', 'You came this far? Annoying.'] },
  { id: 'court', name: 'The Hollow Court', emoji: '', mech: 'mirror', realm: 'court', ambient: 0.2, desc: 'Her old kingdom. The mirrors tell the truth. Most of them.', hand: {},
    lines: ['Look into the glass. It is kinder than I am.', 'Every mirror here remembers her face.', 'Do not meet yourself. You will not like her.'] },
  { id: 'reliquary', name: 'The Iron Reliquary', emoji: '', mech: 'memory', realm: 'reliquary', ambient: 0.3, desc: 'The machines remember how you moved last time', hand: {},
    lines: ['The presses remember you.', 'Do it the same way twice. I dare you.', 'Iron never forgets. Neither do I.'] },
  { id: 'unwritten', name: 'The Unwritten', emoji: '', mech: 'unwritten', realm: 'unwritten', ambient: 0.55, desc: 'Where failed levels go. Reality is still being written.', hand: {},
    lines: ['This place is not finished. Neither are you.', 'Walk where the ink is wet.', 'The floor is being written as we speak.'] },
];

const QUIZ = [
  { q: '2 × 2 = ?', opts: ['1', '3', '4', '6', '8', '22', '0', '7', '9'], trap: '4', safe: '22', safeMsg: '2 and 2 makes 22. Obviously', trapMsg: 'Correct answer, but the Developer failed math' },
  { q: '1 + 1 = ?', opts: ['2', '11', '3', '0', '5', '7', '1', '4', '9'], trap: '2', safe: '11', safeMsg: 'One and one… side by side = 11', trapMsg: 'Correct answer, but the Developer skipped math class' },
  { q: 'Pick the BIGGEST number', opts: ['9', '99', '1', '7', '999', '42', '5', '3', '8'], trap: '999', safe: '1', safeMsg: '1 is #1, duh', trapMsg: 'Biggest? I meant biggest VIBE.' },
  { q: '3 + 3 = ?', opts: ['6', '33', '9', '3', '0', '12', '8', '5', '1'], trap: '6', safe: '9', safeMsg: "It's a 6… upside down. Gravity is fake", trapMsg: 'Correct, but I was standing on my head' },
  { q: 'How many sides does a triangle have?', opts: ['3', '2', '4', '1', '0', '5', '6', '8', '9'], trap: '3', safe: '2', safeMsg: 'Inside and outside. Duh', trapMsg: '3?? Correct, but this is MY triangle.' },
  { q: '9 + 10 = ?', opts: ['19', '21', '910', '1', '90', '18', '20', '0', '11'], trap: '19', safe: '21', safeMsg: "Everybody knows it's 21", trapMsg: '19? Calculator user detected. Correct, but no.' },
  { q: 'Is this a trap?', opts: ['YES', 'NO', 'IDK', '?', 'LOL', 'NAH', 'YEP', 'UHH', 'OK'], trap: 'YES', safe: 'NO', safeMsg: "See? Not a trap. I'd never", trapMsg: 'Correct! It was a trap.' },
  { q: '√16 = ?', opts: ['4', '8', '16', '2', '256', '6', '1', '0', '42'], trap: '42', safe: '4', safeMsg: 'Plot twist: the dev finally learned math', trapMsg: 'Trying to outsmart me? Cute.' },
  { q: '0 × 1000 = ?', opts: ['0', '1000', '1', '10', '100', '00', '∞', '?', '-1'], trap: '0', safe: '1000', safeMsg: 'Zero is so negative. I chose positivity', trapMsg: 'Correct answer, but the Developer failed math AGAIN' },
  { q: 'What do I want?', opts: ['BLOOD', 'SOULS', 'YOU', 'SLEEP', 'FIRE', 'LOVE', 'BONES', 'TEARS', '?'], trap: 'YOU', safe: '?', safeMsg: "Even I don't know. Respect", trapMsg: 'Obsessed. Noted.' },
];
const WRONG = ['Wrong! Even I knew that', 'No.', 'Did you even go to school?', 'Not even close.', 'Bold choice. Wrong, but bold.'];

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- side-scrolling generator ----------
function genStory(wi, k, seed) {
  const world = WORLDS[wi];
  if (world.mech === 'quiz') return genQuiz(k, wi);
  const R = rng(seed ?? wi * 1000 + k * 37 + 11);
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = a => a[Math.floor(R() * a.length)];
  const W = 30 + (k - 1) * 3 + (world.mech === 'chaos' ? 6 : 0), H = 17;
  const g = Array.from({ length: H }, (_, y) => Array(W).fill(y >= 14 ? '#' : '.'));
  const ev = [], flat = [], signs = [];
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  const pit = (x, w) => { for (let i = 0; i < w; i++) for (let y = 14; y < H; y++) set(x + i, y, '.'); };
  g[13][2] = 'P';
  ev.push({ t: 0.3, say: pick(world.lines) });

  const told = new Set(), tell = (x, hint) => { if (!told.has(hint)) { told.add(hint); ev.push({ x: Math.max(0, x - 4), hint }); } };
  const S = {
    pit: (x, room) => { const w = Math.min(room, ri(2, k >= 6 ? 3 : 2)); if (w < 2) return 0; pit(x, w); return w; },
    spikes: (x, room) => { const n = Math.min(room, ri(1, k >= 4 ? 2 : 1)); for (let i = 0; i < n; i++) set(x + i, 13, '^'); return n; },
    step: (x, room) => { const h = ri(1, 2), len = Math.min(room, ri(2, 3)); for (let i = 0; i < len; i++) for (let y = 14 - h; y < 14; y++) set(x + i, y, '#'); return len; },
    // crumble
    bridge: (x, room) => { const len = Math.min(room, ri(3, 4 + k)); if (len < 3) return 0; pit(x, len); for (let i = 0; i < len; i++) set(x + i, 14, 'f'); return len; },
    collapse: (x, room) => { const w = ri(2, 3); if (room < w + 2) return 0; const off = k >= 7 ? 1 : 2; ev.push({ x, collapse: [x + off, x + off + w - 1, 14, 16], shake: 3, ...(R() < 0.4 ? { say: pick(['Oops.', 'My bad.', 'The floor said no.']) } : {}) }); return w + off; },
    // pop
    hidden: (x, room) => { const n = Math.min(room, ri(1, k >= 5 ? 2 : 1)); for (let i = 0; i < n; i++) set(x + i, 13, 'v'); return n; },
    popAhead: (x, room) => { if (room < 4) return 0; const sp = [[x + 2, 13]]; if (k >= 6) sp.push([x + 3, 13]); ev.push({ x, spikes: sp }); return 4; },
    landTrap: (x, room) => { if (room < 4) return 0; set(x, 13, '^'); set(x + 3, 13, 'v'); return 4; },
    corridor: (x, room) => { const L = Math.min(room, ri(4, 6)); if (L < 4) return 0; for (let i = 0; i < L; i++) { set(x + i, 9, '#'); if (i % 2 === 1) set(x + i, 10, 'V'); } if (k >= 3) set(x + 2, 13, '^'); return L; },
    // troll: the obvious safe spot is not safe
    trustMe: (x, room) => {
      if (room < 4) return 0;
      const sign = pick(['✓ SAFE', 'STAND HERE', '100% SAFE', 'TRUST ME']);
      signs.push({ x: x + 1.5, y: 10.6, text: sign, size: 16 });
      ev.push({ x: x + 1, collapse: [x + 1, x + 2, 14, 16], dev: true, say: pick(['Nah. Changed my mind.', 'The sign was a suggestion.', 'Safe for ME, not for you.', 'I wrote that sign before I got bored.']) });
      return 4;
    },
    // door
    fakeDoor: (x, room) => { if (room < 3) return 0; set(x + 1, 13, 'd'); return 3; },
    // mood
    moodPad: (x, room) => { if (room < 4) return 0; set(x, 13, 'r'); set(x + 3, 13, '^'); return 4; },
    moodEvt: (x, room) => { if (room < 5) return 0; ev.push({ x, reverse: 2 + k * 0.2, say: pick(['Mood swing', 'Ugh. Reversed. Deal with it', "I changed my mind about directions"]) }); pit(x + 3, 2); return 5; },
    // gravity
    flipTunnel: (x, room) => {
      const L = Math.min(ri(4, Math.min(9, 4 + k)), room - 5); if (L < 4) return 0;
      set(x, 13, 'g'); pit(x + 2, L);
      for (let c = x - 1; c <= x + L + 4; c++) set(c, 3, '#');
      set(x + L + 3, 4, 'g');
      const n = Math.min(Math.floor(L / 3), 1 + Math.floor(k / 3));
      for (let j = 0; j < n; j++) { const c = x + 3 + j * 3; if (c < x + L + 1) set(c, 4, 'V'); }
      return L + 5;
    },
    // saws
    lowSaw: (x, room) => { if (room < 3) return 0; set(x + 1, 12, 'o'); return 3; },
    rollSaw: (x, room) => { if (room < 2) return 0; ev.push({ x, saw: [Math.min(x + 12, W - 1), 13, -(4 + k * 0.25), 0] }); if (k >= 8) ev.push({ x: x + 1, saw: [Math.max(0, x - 9), 13, 5, 0] }); return 2; },
    pitSaw: (x, room) => { if (room < 4) return 0; pit(x + 1, 2); set(x + 1, 10, 'o'); return 4; },
    ride: (x, room) => { if (room < 6) return 0; pit(x, 6); set(x + 2, 14, 'm'); if (k >= 5) set(x + 3, 11, 'o'); return 6; },
    // crush
    crush: (x, room) => { const n = k >= 5 ? ri(1, 2) : 1; if (room < 3 + n) return 0; ev.push({ x, crush: [x + 3, n] }); return 3 + n; },
    crush2: (x, room) => { if (room < 6) return 0; ev.push({ x, crush: [x + 2, 1] }); ev.push({ x: x + 3, crush: [x + 5, 1] }); return 6; },
    // ghost
    fakeFloor: (x, room) => { const w = Math.min(room, ri(2, 3)); if (w < 2) return 0; pit(x, w); for (let i = 0; i < w; i++) set(x + i, 14, 'x'); return w; },
    invisible: (x, room) => { const w = ri(5, 6); if (room < w) return 0; pit(x, w); set(x + 2, 14, 'i'); if (w === 6) set(x + 3, 14, 'i'); return w; },
    fakeStep: (x, room) => { if (room < 2) return 0; set(x, 13, '^'); set(x + 1, 13, '^'); set(x, 12, 'x'); set(x + 1, 12, 'x'); return 2; },
    // new: walk through the glass saint, never jump near her
    saint: (x, room) => { if (room < 3) return 0; set(x + 1, 13, 'G'); tell(x, 'The glass saint is harmless. Unless you jump.'); return 3; },
    // new: a bridge of bleeding blocks that dissolves and grows back with spikes
    bleed: (x, room) => { const len = Math.min(room, ri(3, 5)); if (len < 3) return 0; pit(x, len); for (let i = 0; i < len; i++) set(x + i, 14, 'b'); tell(x, 'Bleeding stone dissolves, then grows back with teeth.'); return len; },
    // new: a stone eye watches a gap; move while it is open and the floor bites
    eye: (x, room) => { if (room < 9) return 0; set(x + 4, 8, 'O'); pit(x + 4, 2); tell(x, 'When the eye opens, stand still.'); return 9; },
    // new: a false soul under low spikes; it makes your next jumps far too strong
    // the looking glass: hidden spikes and false floor behind it, visible only in the glass
    glass: (x, room) => {
      if (room < 8) return 0; set(x, 10, 'M');
      const a = x + 1 + ri(0, 2), b = x + 4 + ri(0, 2); set(a, 13, 'v'); if (k >= 3) { pit(b, 1); set(b, 14, 'x'); } else set(b, 13, 'v');
      tell(x, 'The looking glass shows what is really there.'); return 8;
    },
    // the cracked mirror: wait until your reflection fades before you cross
    narc: (x, room) => { if (room < 6) return 0; set(x + 2, 11, 'N'); tell(x, 'Cracked glass. Wait for her to fade before you cross.'); return 6; },
    // an iron press that remembers when you walked under it last time
    press: (x, room) => { if (room < 4) return 0; set(x + 1, 13, 'Y'); tell(x, 'The press remembers your timing. Change it.'); return 4; },
    pressRow: (x, room) => { if (room < 10) return 0; set(x + 1, 13, 'Y'); set(x + 4, 13, 'Y'); set(x + 7, 13, 'Y'); return 10; },
    // ink bridge: written and erased in a slow wave
    ink: (x, room) => { const len = Math.min(room, ri(5, 5 + Math.min(4, k))); if (len < 5) return 0; pit(x, len); for (let i = 0; i < len; i++) set(x + i, 14, 'U'); tell(x, 'Walk where the ink is wet.'); return len; },
    judas: (x, room) => { if (room < 7) return 0; for (let i = 0; i < 7; i++) { set(x + i, 8, '#'); set(x + i, 9, 'V'); } set(x + 2, 12, 'j'); set(x + 5, 13, '^'); tell(x, 'A soul that spins the wrong way is lying.'); return 7; },
  };
  const MECH = {
    crumble: ['bridge', 'collapse', 'bridge'], pop: ['hidden', 'popAhead', 'landTrap', 'corridor'], door: ['fakeDoor', 'pit', 'spikes'],
    mood: ['moodPad', 'moodEvt'], gravity: ['flipTunnel'], saw: ['lowSaw', 'rollSaw', 'pitSaw', 'ride'], crush: ['crush', 'crush2'],
    ghost: ['fakeFloor', 'invisible', 'fakeStep'],
    mirror: ['glass', 'narc', 'glass', 'hidden', 'fakeFloor'], memory: ['press', 'pressRow', 'press', 'lowSaw', 'rollSaw'], unwritten: ['ink', 'ink', 'invisible', 'fakeFloor'],
  };
  const pool = (world.mech === 'chaos'
    ? ['bridge', 'collapse', 'hidden', 'popAhead', 'landTrap', 'moodPad', 'lowSaw', 'rollSaw', 'crush', 'fakeFloor', 'pitSaw', 'corridor']
    : MECH[world.mech]).slice();
  // the newer traps join the mix as a realm goes deeper
  const NEW = { mirror: ['saint', 'eye'], memory: ['bleed', 'crush'], unwritten: ['eye', 'saint'], crumble: ['bleed'], pop: ['judas'], ghost: ['saint', 'eye'], mood: ['eye'], door: ['saint'], crush: ['bleed'], saw: ['bleed'], chaos: ['saint', 'eye', 'bleed', 'judas'] };
  if (k >= 3) for (const n of NEW[world.mech] || []) pool.push(n);
  const generic = ['pit', 'spikes', 'step'];
  // mechanic share grows with k
  const mechChance = 0.55 + k * 0.04;
  let x = 5; const end = W - 6;
  while (x < end) {
    const room = end - x;
    const name = R() < mechChance ? pick(pool) : pick(generic);
    let used = (k >= 2 && R() < 0.06 + k * 0.012) ? S.trustMe(x, room) : S[name](x, room);
    if (!used) used = 1;
    const pad = k >= 8 ? ri(1, 2) : ri(2, 3);
    for (let i = 0; i < pad; i++) flat.push(x + used + i);
    x += used + pad;
  }
  const flatOk = flat.filter(c => c > 3 && c < W - 4 && g[13][c] === '.' && g[14][c] === '#');
  // door
  set(W - 3, 13, 'D');
  if (k >= 4 && flatOk.length) set(flatOk[Math.floor(flatOk.length / 2)], 13, 'C');
  const hc = flatOk.length ? pick(flatOk) : 6; if (g[11][hc] === '.') set(hc, 11, 'h');
  // world-specific endings
  if (world.mech === 'door' || (world.mech === 'chaos' && k % 3 === 0)) {
    const runs = Math.min(3, 1 + Math.floor(k / 4));
    let prev = null, cur = [W - 3, 13];
    for (let i = 0; i < runs; i++) {
      const id = 'run' + i, usePlat = R() < 0.4;
      const c = i === runs - 1 && R() < 0.5 ? W - 3 : (flatOk.length ? pick(flatOk) : 3);
      const e = { id, say: pick(['I need space.', 'Changed my mind', 'Catch me if you can', 'Ok come back', 'Not there. HERE.']) };
      if (i === 0) e.x = W - 7; else { e.after = prev; e.near = [cur[0], cur[1], 2.2]; }
      if (usePlat) { e.fill = [c - 1, c + 1, 12, 12, '#']; e.moveDoor = [c, 11]; cur = [c, 11]; } else { e.moveDoor = [c, 13]; cur = [c, 13]; }
      if (i > 0 && k >= 7) e.diff = 'medium';
      ev.push(e); prev = id;
    }
  } else if (k >= 6 && R() < 0.5) {
    ev.push({ x: W - 6, diff: 'medium', spikes: [[W - 4, 13]], say: pick(['Almost! …not.', 'So close', 'Door tax.']) });
  }
  if (world.mech === 'chaos') {
    if (k >= 3) ev.push({ t: 1.5, diff: 'medium', chase: { dir: 1, speed: 1.3 + k * 0.07 }, say: "Don't walk away from me!!" });
    if (k >= 5 && R() < 0.5) ev.push({ x: Math.floor(W / 3), dark: true, say: 'Lights off ' }, { x: Math.floor(W * 0.75), dark: false });
  }
  if (world.mech === 'ghost' && k >= 4) ev.push({ t: 0, hint: 'Some tiles are fake, some are invisible…' });
  return { map: g.map(r => r.join('')), events: ev, signs, realm: world.realm, ambient: world.ambient };
}

function genQuiz(k) {
  const R = rng(9000 + k * 13);
  const Q = QUIZ[(k - 1) % QUIZ.length];
  const opts = Q.opts.slice();
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  const holes = [3, 6, 9, 12, 15, 18, 21, 24, 27];
  const walk = '###.##.##.##.##.##.##.##.##.##';
  const rows = [];
  rows.push('.............................D');
  for (let i = 0; i < 4; i++) rows.push('..............................');
  rows.push('.P..........................d.');
  for (let i = 0; i < 6; i++) rows.push(walk);
  rows.push(holes.reduce((s, c) => s.slice(0, c) + 'a' + s.slice(c + 1), '..............................'));
  for (let i = 0; i < 4; i++) rows.push('..............................');
  const labels = {}, events = [{ t: 0.3, say: 'POP QUIZ! Drop into the right answer', hint: 'Wrong answers drop you. Think like a troll…' }];
  holes.forEach((c, i) => {
    const o = opts[i]; labels[c +',12'] = o;
    if (o === Q.safe) events.push({ stand: [c, 12], moveDoor: [c, 11], say: Q.safeMsg });
    else events.push({ stand: [c, 12], collapse: [c, c, 12, 12], say: o === Q.trap ? Q.trapMsg : WRONG[i % WRONG.length], ...(o === Q.trap ? { dev: true } : {}) });
  });
  if (k >= 6) events.push({ t: 4, diff: 'hard', saw: [29, 5, -3, 0], say: 'Pencils down! ' });
  return { map: rows, events, labels, signs: [{ x: 15, y: 2.2, text: Q.q }], quiz: true };
}

// ---------- tower generator ----------
function genTower(k) {
  const R = rng(5000 + k * 91);
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const W = 30, H = 34 + k * 4;
  const g = Array.from({ length: H }, (_, y) => Array(W).fill(y >= H - 2 ? '#' : '.'));
  g[H - 3][3] = 'P';
  let y = H - 4, left = 4, pw = 6, dir = 1;
  const plats = [];
  while (y > 5) {
    const w = Math.max(2, 5 - Math.floor(k / 3) + ri(-1, 1));
    let nl = left + dir * ri(2, pw);
    if (nl < 1 || nl + w > W - 1) { dir = -dir; nl = left + dir * ri(2, pw); }
    nl = Math.max(1, Math.min(W - 1 - w, nl));
    // keep horizontal gap <= 2
    if (nl > left + pw + 2) nl = left + pw + 2; if (nl + w < left - 2) nl = left - 2 - w;
    const overlapPrev = nl < left + pw && nl + w > left;
    const crumble = !overlapPrev && k >= 1 && R() < 0.22 + k * 0.04;
    for (let i = 0; i < w; i++) g[y][nl + i] = crumble ? 'f' : '-';
    if (!crumble && k >= 1 && R() < 0.22 + k * 0.03 && w >= 4) g[y - 1][nl + 1 + ri(0, w - 3)] = 'v';
    plats.push({ y, l: nl, w });
    left = nl; pw = w; if (R() < 0.3) dir = -dir;
    y -= 2;
  }
  const tl = Math.max(1, Math.min(W - 6, left + (dir > 0 ? 2 : -2)));
  for (let i = 0; i < 5; i++) g[y][tl + i] = '#';
  g[y - 1][tl + 2] = 'D';
  const mid = plats[Math.floor(plats.length / 2)];
  if (mid && g[mid.y - 1][mid.l + 1] === '.') g[mid.y - 1][mid.l + 1] = 'h';
  if (k >= 3) { const cp = plats[Math.floor(plats.length * 0.6)]; if (cp && g[cp.y][cp.l] === '-' && g[cp.y - 1][cp.l] === '.') g[cp.y - 1][cp.l] = 'C'; }
  const ev = [{ t: 0.3, say: ['Up. Now.', 'Climb.', 'The view is worth it. Probably.'][k % 3] }];
  plats.forEach((p, i) => { if (k >= 1 && i % Math.max(2, 5 - Math.floor(k / 2)) === 1) { const fromLeft = R() < 0.5; ev.push({ y: p.y - 1, saw: [fromLeft ? 0 : 29, p.y - 1, (fromLeft ? 1 : -1) * (4 + k * 0.2), 0] }); } });
  if (k >= 4) ev.push({ y: Math.floor(H / 2), diff: 'medium', reverse: 2, say: 'Mood swing mid-climb.' });
  if (k >= 6) ev.push({ y: Math.floor(H / 3), dark: true, say: 'Lights out.' }, { y: Math.floor(H / 5), dark: false });
  return { map: g.map(r => r.join('')), events: ev, vertical: true };
}


// ---------- descent generator: fall down a shaft while a spiked ceiling comes down after you ----------
function genShaft(k) {
  const R = rng(7000 + k * 53);
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = a => a[Math.floor(R() * a.length)];
  const W = 30, n = 6 + k, H = 6 + n * 5;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const set = (x, y, c) => { if (x > 0 && x < W - 1 && y >= 0 && y < H) g[y][x] = c; };
  for (let y = 0; y < H; y++) { g[y][0] = '#'; g[y][W - 1] = '#'; }
  for (let x = 0; x < W; x++) { g[0][x] = '#'; g[H - 1][x] = '#'; g[H - 2][x] = '#'; }
  const ev = [];
  let land = ri(3, 7);
  g[3][land] = 'P';
  const soulAt = ri(1, n - 2), cpAt = Math.floor(n / 2);
  for (let j = 0; j <= n; j++) {
    const y = 4 + j * 5, last = j === n;
    const right = land < W / 2;
    // the gap you fall through, on the far side from where you landed
    const gw = k >= 5 ? 2 : 3;
    const gx = right ? ri(W - 9, W - 3 - gw) : ri(2, 7);
    if (!last) for (let x = 1; x < W - 1; x++) if (x < gx || x >= gx + gw) g[y][x] = '#';
    const from = land + (right ? 2 : -2), to = last ? (right ? W - 4 : 3) : (right ? gx - 2 : gx + gw + 1);
    const lo = Math.min(from, to), hi = Math.max(from, to);
    // obstacles along the walk
    const kinds = ['spike', 'spike'];
    if (k >= 1) kinds.push('hidden');
    if (k >= 2) kinds.push('crumble');
    if (k >= 3) kinds.push('saw');
    if (k >= 5) kinds.push('fake');
    let x = right ? lo + ri(1, 2) : hi - ri(1, 2);
    const step = () => (right ? 1 : -1) * ri(4, 6);
    let sawn = false;
    while (x >= lo && x <= hi) {
      const kind = pick(kinds);
      if (kind === 'spike') set(x, y - 1, '^');
      else if (kind === 'hidden') set(x, y - 1, 'v');
      else if (kind === 'crumble' && !last) { for (let i = 0; i < 3; i++) if (g[y][x + i] === '#') set(x + i, y, 'f'); }
      else if (kind === 'fake' && !last) { if (g[y][x] === '#' && g[y][x + 1] === '#') { set(x, y, 'x'); set(x + 1, y, 'x'); } }
      else if (kind === 'saw' && !sawn) { sawn = true; ev.push({ yd: y - 3, saw: [right ? W - 2 : 1, y - 1, (right ? -1 : 1) * (3.6 + k * 0.2), 0], say: pick(['Jump.', 'Incoming.', 'Mind your ankles.']) }); }
      x += step();
    }
    // a spike behind where you land, for anyone who drifts
    if (k >= 4 && !last) set(land + (right ? -2 : 2), y - 1, '^');
    if (j === soulAt) set(right ? lo + 1 : hi - 1, y - 3, 'h');
    if (j === cpAt && k >= 2 && g[y - 1][land] === '.') set(land, y - 1, 'C');
    if (last) {
      const door = right ? W - 3 : 2;
      set(door, H - 3, 'D');
      if (k >= 3) set(right ? door - 4 : door + 4, H - 3, 'd');
    }
    land = gx + Math.floor(gw / 2);
  }
  ev.push(
    { t: 0.3, say: pick(['Down. Now.', 'Fall faster than the ceiling.', "Don't look up."]) },
    { t: 1.6, only: 'easy', descend: 0.8 + k * 0.05 },
    { t: 1.3, only: 'medium', descend: 1.05 + k * 0.06 },
    { t: 1.0, only: 'hard', descend: 1.25 + k * 0.07 },
  );
  return { map: g.map(r => r.join('')), events: ev, vertical: true, descent: true };
}

// ---------- the labyrinth (3D): only parameters live here, the scene is built in maze3d.js ----------
const MAZE_NAMES = ['The Antechamber', 'Whispering Halls', 'The Ossuary', 'Weeping Walls', 'Her Garden', 'The Catacombs', 'Bone Chapel', 'The Drowned Cellar', 'Blackout', 'Her Heart'];
const DESCENT_NAMES = ['The Well', 'Mineshaft', 'Throat', 'The Oubliette', 'Bottomless', 'Hollow Spine', 'The Drop', 'Into the Pit', 'Ninth Floor Down', 'Her Cellar'];

// ---------- daily curse: one level a day, the same for everyone ----------
export function dayIndex(d = new Date()) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
const CURSES = ['Hanged', 'Drowned', 'Burned', 'Buried', 'Forgotten', 'Faithless', 'Hollow', 'Bleeding', 'Nameless', 'Unforgiven', 'Starving', 'Sleepless'];
function genDaily(day) {
  const R = rng(day * 7919 + 3);
  const pool = WORLDS.map((w, i) => i).filter(i => WORLDS[i].mech !== 'quiz');
  const wi = pool[Math.floor(R() * pool.length)], k = 6 + Math.floor(R() * 5);
  return { ...genStory(wi, k, day * 31 + 7), world: wi, name: `The ${CURSES[day % CURSES.length]} Curse` };
}

// ---------- the last attempt: 10 rooms, rising difficulty, a new run every time ----------
let gSeed = 1;
export function newGauntlet() { gSeed = (Math.random() * 1e9) | 0; for (const k of [...cache.keys()]) if (k.startsWith('gauntlet')) cache.delete(k); }
function genGauntlet(i) {
  const R = rng(gSeed + i * 101);
  const pool = WORLDS.map((w, j) => j).filter(j => WORLDS[j].mech !== 'quiz');
  const wi = pool[Math.floor(R() * pool.length)], k = Math.min(10, 2 + i);
  const lv = genStory(wi, k, gSeed + i * 7);
  lv.map = lv.map.map(r => r.replace(/C/g, '.')); // no checkpoints. No mercy.
  return { ...lv, world: wi, name: genName(WORLDS[wi], k) };
}

// ---------- public API ----------
const cache = new Map();
const handById = id => HANDMADE.find(l => l.id === id);
const TOWER_ORDER = ['w1', 1, 2, 'w2', 3, 4, 'w3', 5, 6, 7];
const TOWER_NAMES = ['The Spire', 'Stairway to Nowhere', 'Bell Tower', 'Gallows Climb', 'Bone Ladder', 'Ladder of Lies', "Devil's Vanity", 'The Steeple', 'Cathedral of Teeth', 'Her Tower'];

const RITE_NAMES = {
  procession: ['The Mourners', 'Hush', 'Faces in the Hoods', 'Snuffed', 'The Altar'],
  bellfry: ['The First Toll', 'Rope and Rot', 'Stone Wings', 'The Hanging Hour', 'Her Wedding Bell'],
};
// the room behind everything: only reachable after Her Throne (story 10-10)
const DEV_ROOM = { name: "The Developer's Room", realm: 'unwritten', ambient: 0.62, calm: true,
  map: [
    '........................................',
    '...............M.......................#',
    '.......................................#',
    '.......................................#',
    '.......................................#',
    '..P....................................#',
    '########################################',
    '########################################',
    '########################################'],
  props: [{ k: 'shelf', x: 6, y: 10 }, { k: 'chair', x: 26, y: 14 }, { k: 'desk', x: 28, y: 14 }, { k: 'lamp', x: 35, y: 14 }, { k: 'papers', x: 20, y: 14 }],
  events: [
    { t: 0.8, say: 'Huh.', dev: true },
    { x: 7, say: 'Wait. How did you get in here?', dev: true },
    { x: 12, say: 'So this is where you sit.' },
    { x: 19, say: "Well. You weren't supposed to get here.", dev: true },
    { x: 24, say: 'Neither were you.' },
    { x: 29, secret: true },
  ] };
export function levelCount(mode) { return mode === 'wayup' ? TOWER_ORDER.length : mode === 'story' ? WORLDS.length * 10 : mode === 'daily' ? 1 : RITE_NAMES[mode] ? 5 : 10; }
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function levelLabel(mode, i) {
  if (mode === 'wayup') return `Tower ${i + 1}`;
  if (mode === 'descent') return `Shaft ${i + 1}`;
  if (mode === 'maze') return `Hall ${i + 1}`;
  if (mode === 'procession') return `Rite ${i + 1}`;
  if (mode === 'secret') return '???';
  if (mode === 'bellfry') return `Flight ${i + 1}`;
  if (mode === 'gauntlet') return `Room ${i + 1} of 10`;
  if (mode === 'daily') { const d = new Date(i * 864e5); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; }
  return `${Math.floor(i / 10) + 1}-${(i % 10) + 1}`;
}
export function getLevel(mode, i) {
  const key = mode + i;
  if (cache.has(key)) return cache.get(key);
  let def;
  if (mode === 'wayup') {
    const o = TOWER_ORDER[i];
    def = typeof o === 'string' ? { ...HAND_TOWERS.find(t => t.id === o) } : { ...genTower(o) };
    def.name = TOWER_NAMES[i];
    def.events = (def.events || []).filter(e => !e.lava).concat([
      { t: 1.2, only: 'easy', lava: 0.5 + i * 0.05, say: 'The blood is rising.' },
      { t: 1, only: 'medium', lava: 0.72 + i * 0.06, say: 'The blood is rising. Hurry.' },
      { t: 0.8, only: 'hard', lava: 0.9 + i * 0.07, say: 'Climb or drown.' },
    ]);
  } else if (mode === 'descent') {
    def = { ...genShaft(i), name: DESCENT_NAMES[i] };
  } else if (mode === 'maze') {
    def = { maze: true, N: 5 + i, seed: 4242 + i * 977, name: MAZE_NAMES[i] };
  } else if (mode === 'secret') {
    def = { ...DEV_ROOM };
  } else if (RITE_NAMES[mode]) {
    def = { rite: mode, seed: 9137 + i * 613 + (mode === 'bellfry' ? 50000 : 0), name: RITE_NAMES[mode][i] };
  } else if (mode === 'daily') {
    def = genDaily(i);
  } else if (mode === 'gauntlet') {
    def = genGauntlet(i);
  } else {
    const wi = Math.floor(i / 10), k = (i % 10) + 1, w = WORLDS[wi];
    const hid = w.hand[k];
    def = hid ? { ...handById(hid) } : { ...genStory(wi, k), name: genName(w, k) };
    def.world = wi;
  }
  def.id = mode + '-' + i; def.label = levelLabel(mode, i);
  cache.set(key, def);
  return def;
}
const NAME_BITS = {
  crumble: ['Weak Foundations', 'Trust Fall', 'Brittle Bones', 'Rot Beneath', 'The Floor Lies', 'Sinkhole', 'Shallow Grave', 'Sinking Feeling', 'Rock Bottom'],
  pop: ['Bite Marks', 'Iron Maiden', 'Hidden Teeth', 'Sharp Tongue', 'Thornbed', 'Pins and Needles', 'Bed of Nails', 'Impaled', 'The Jaw'],
  door: ['Exit Wound', 'No Way Out', 'Knock Twice', 'Wrong Door', 'Closure', 'Mixed Signals', 'Locked In', 'Doorway to Nowhere', 'Revolving Grave'],
  mood: ['Bad Omen', 'Not Fine', 'Whiplash', 'Hysteria', 'Reverse Psalm', 'Overthinking', 'Hex', 'Spiral', 'Possessed'],
  gravity: ['Head Over Heels', 'Hanged', 'Ceiling Walker', 'Levitation', 'Weightless', 'Sky Is the Floor', 'Fallen Angel', 'Upside-Down Cross', 'Inverted'],
  saw: ['Cutting Remarks', 'Bonesaw', 'Spin Cycle', 'Flayed', 'Slice of Death', 'Razor Wire', 'Round and Round', 'Cut It Out', 'Guillotine'],
  crush: ['Coffin Lid', 'Heavy Heart', 'Pressure', 'Tombstone', 'Pressed Flowers', 'Dead Weight', 'Weight of Sin', 'Thud', 'Buried Alive'],
  ghost: ['Left on Read', 'Cold Spot', 'See-Through', 'Phantom Floor', 'Invisible String', 'Poltergeist', 'Haunted Hall', 'Trust Issues II', 'Now You See Me'],
  quiz: ['Riddle Me Dead', 'Black Mass Math', 'Trick Question', 'Brain Rot', 'Sacred Geometry', "Devil's Arithmetic", 'Trap Card', 'Square Root of Evil', 'Zero Mercy', 'Final Exam'],
  mirror: ['Vanity', 'The Looking Glass', 'Second Face', 'Ballroom of Bones', 'Silvered', 'Her Reflection', 'Masquerade', 'Glass Coffin', 'The Last Dance', 'Throne of Mirrors'],
  memory: ['Clockwork', 'Iron Lung', 'Muscle Memory', 'The Press', 'Rust', 'Grinding Teeth', 'Same Mistake', 'Pistons', 'The Furnace Heart', 'Perpetual'],
  unwritten: ['First Draft', 'Blank Page', 'Erased', 'Wet Ink', 'Margins', 'Redacted', 'Ghostwriter', 'Unfinished', 'Footnote', 'The End?'],
  chaos: ['Pandemonium', 'Unhinged', 'Final Form', 'Massacre', 'Witching Hour', 'Meltdown', 'Bloodlust', 'Queen of Hell', 'Requiem', 'The Devil Wears Red'],
};
function genName(w, k) { const b = NAME_BITS[w.mech]; return b[(k - 1) % b.length]; }
