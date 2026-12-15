// Supabase: accounts (email + verification) and cloud saves.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const enabled = !!(url && key);
export const sb = enabled ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;

const FRIENDLY = {
  user_already_exists: 'That email already has an account. Sign in instead.',
  email_exists: 'That email already has an account. Sign in instead.',
  invalid_credentials: 'Wrong email or password.',
  weak_password: 'Password too weak. Like my patience.',
  over_email_send_rate_limit: 'Too many emails. Wait a minute.',
  over_request_rate_limit: 'Slow down! Try again in a minute.',
  email_address_invalid: "That email doesn't look right.",
  validation_failed: "That email doesn't look right.",
  same_password: 'That is your old password.',
};
export class CloudError extends Error {
  constructor(e) { super(FRIENDLY[e?.code] || e?.message || 'Something went wrong'); this.code = e?.code; }
}
const unwrap = ({ data, error }) => { if (error) throw new CloudError(error); return data; };
const redirect = () => location.origin + location.pathname;

export async function session() { return enabled ? unwrap(await sb.auth.getSession()).session : null; }
export async function signUp(name, email, password) {
  const d = unwrap(await sb.auth.signUp({ email, password, options: { data: { display_name: name }, emailRedirectTo: redirect() } }));
  // Supabase hides existing emails by returning a user with no identities
  if (d.user && Array.isArray(d.user.identities) && d.user.identities.length === 0) throw new CloudError({ code: 'user_already_exists' });
  return d;
}
export async function login(email, password) { return unwrap(await sb.auth.signInWithPassword({ email, password })); }
export async function resend(email) { return unwrap(await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirect() } })); }
export async function forgot(email) { return unwrap(await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect() })); }
export async function setPassword(password) { return unwrap(await sb.auth.updateUser({ password })); }
export async function logout() { if (enabled) await sb.auth.signOut(); }
export function onAuth(fn) { if (enabled) sb.auth.onAuthStateChange((event, s) => fn(event, s)); }

export async function loadSave(uid) {
  const row = unwrap(await sb.from('players').select('save').eq('id', uid).maybeSingle());
  return row ? row.save : null;
}
let timer = null, pending = null;
export function saveSave(uid, name, save, now = false) {
  pending = { id: uid, name, save: JSON.parse(JSON.stringify(save)), updated_at: new Date().toISOString() };
  clearTimeout(timer);
  const run = async () => { const p = pending; pending = null; if (!p) return; const { error } = await sb.from('players').upsert(p); if (error) console.warn('cloud save failed:', error.message); };
  if (now) return run();
  timer = setTimeout(run, 1500);
}
export function flush() { clearTimeout(timer); if (pending) saveSave(pending.id, pending.name, pending.save, true); }

// ---------- leaderboards + ghosts ----------
// one best run per player, level and difficulty. Fails quietly if the table is not there yet,
// and stops asking for the rest of the session once it knows the table is missing.
let boardsOff = false;
const missing = e => e && (e.code === 'PGRST205' || e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''));
export async function submitRun(r) {
  if (!enabled || boardsOff) return;
  const { data: s } = await sb.auth.getSession(); if (!s.session) return;
  const uid = s.session.user.id;
  const { data: mine } = await sb.from('runs').select('time_ms').eq('user_id', uid).eq('level_id', r.level_id).eq('diff', r.diff).maybeSingle();
  if (mine && mine.time_ms <= r.time_ms) return;
  const { error } = await sb.from('runs').upsert({ user_id: uid, ...r }, { onConflict: 'user_id,level_id,diff' });
  if (error) console.warn('leaderboard:', error.message);
}
export async function topRuns(level_id, diff, limit = 5) {
  if (!enabled || boardsOff) return null;
  const { data, error } = await sb.from('runs').select('name,time_ms,deaths').eq('level_id', level_id).eq('diff', diff).order('time_ms').limit(limit);
  if (missing(error)) boardsOff = true;
  return error ? null : data;
}
export async function bestGhost(level_id, diff) {
  if (!enabled || boardsOff) return null;
  const { data, error } = await sb.from('runs').select('name,time_ms,path').eq('level_id', level_id).eq('diff', diff).not('path', 'is', null).order('time_ms').limit(1).maybeSingle();
  if (missing(error)) boardsOff = true;
  return error ? null : data;
}
