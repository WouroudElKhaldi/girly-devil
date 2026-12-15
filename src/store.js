// Player accounts + saves. Real accounts live in Supabase; guests save in this browser only.
import { Avatar } from './avatar.js';
import * as Cloud from './cloud.js';

const GUEST = 'gd_guest_v1', GUEST_ON = 'gd_guest_session_v1';
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const prog = () => ({ easy: { unlocked: 1, best: {} }, medium: { unlocked: 1, best: {} }, hard: { unlocked: 1, best: {} } });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function defaultSave() {
  return {
    avatar: Avatar.preset('girl'), theme: 'crimson', difficulty: 'easy',
    settings: { sfx: true, music: true, shake: true, ghost: true },
    progress: { story: prog(), wayup: prog(), descent: prog(), maze: prog(), procession: prog(), bellfry: prog(), daily: prog() },
    stats: { deaths: 0, wins: 0, causes: {}, gauntletBest: 0 },
  };
}
function merge(def, v) {
  if (typeof def !== 'object' || def === null || Array.isArray(def)) return v === undefined ? def : v;
  const out = { ...def };
  if (v && typeof v === 'object') for (const k in v) out[k] = k in def ? merge(def[k], v[k]) : v[k];
  return out;
}

export const Store = {
  user: null, // { name, email, id, guest, save }
  cloud: Cloud.enabled,

  async restore() {
    if (Cloud.enabled) {
      const s = await Cloud.session().catch(() => null);
      if (s) { await this.fromSession(s); return true; }
    }
    if (read(GUEST_ON, false)) { this.guest(); return true; }
    return false;
  },
  async fromSession(s) {
    const u = s.user;
    const name = (u.user_metadata && u.user_metadata.display_name) || u.email.split('@')[0];
    const remote = await Cloud.loadSave(u.id).catch(() => null);
    this.user = { name, email: u.email, id: u.id, guest: false, save: merge(defaultSave(), remote || {}) };
    if (!remote) Cloud.saveSave(u.id, name, this.user.save, true);
    localStorage.removeItem(GUEST_ON);
  },
  async signUp(name, email, pass) {
    name = (name || '').trim(); email = (email || '').trim();
    if (!/^[\w .-]{3,16}$/.test(name)) throw new Error('Name: 3–16 letters or numbers');
    if (!EMAIL.test(email)) throw new Error("That email doesn't look right");
    if ((pass || '').length < 6) throw new Error('Password: at least 6 characters');
    const d = await Cloud.signUp(name, email, pass);
    if (d.session) { await this.fromSession(d.session); return 'in'; }
    return 'verify';
  },
  async login(email, pass) {
    email = (email || '').trim();
    try { const d = await Cloud.login(email, pass); await this.fromSession(d.session); return 'in'; }
    catch (e) { if (e.code === 'email_not_confirmed') return 'verify'; throw e; }
  },
  resend: email => Cloud.resend(email),
  forgot: email => { if (!EMAIL.test((email || '').trim())) throw new Error('Type your email first'); return Cloud.forgot(email.trim()); },
  setPassword: p => { if ((p || '').length < 6) throw new Error('Password: at least 6 characters'); return Cloud.setPassword(p); },
  guest() { write(GUEST_ON, true); this.user = { name: 'Guest', guest: true, save: merge(defaultSave(), read(GUEST, {})) }; },
  async logout() { Cloud.flush(); if (this.user && !this.user.guest) await Cloud.logout(); localStorage.removeItem(GUEST_ON); this.user = null; },
  get save() { return this.user.save; },
  persist() {
    if (!this.user) return;
    if (this.user.guest) return write(GUEST, this.user.save);
    Cloud.saveSave(this.user.id, this.user.name, this.user.save);
  },
  record(r, count) {
    const p = this.save.progress[r.mode][r.diff];
    const b = p.best[r.index];
    const nb = !b || r.time < b.time;
    p.best[r.index] = { time: b ? Math.min(b.time, r.time) : r.time, deaths: b ? Math.min(b.deaths, r.deaths) : r.deaths, hearts: Math.max(b ? b.hearts : 0, r.hearts) };
    const before = p.unlocked;
    p.unlocked = Math.min(count, Math.max(p.unlocked, r.index + 2));
    this.save.stats.wins++;
    this.persist();
    return { newBest: nb, unlockedNext: p.unlocked > before };
  },
  totalHearts() {
    let n = 0;
    for (const mode of ['story', 'wayup', 'descent', 'maze', 'procession', 'bellfry']) {
      const best = {};
      for (const d of ['easy', 'medium', 'hard']) for (const [i, b] of Object.entries(this.save.progress[mode][d].best)) best[i] = Math.max(best[i] || 0, b.hearts || 0);
      n += Object.values(best).reduce((a, b) => a + b, 0);
    }
    return n;
  },
  cleared() { return Math.max(...['easy', 'medium', 'hard'].map(d => Object.keys(this.save.progress.story[d].best).length)); },
};
addEventListener('pagehide', () => Cloud.flush());
