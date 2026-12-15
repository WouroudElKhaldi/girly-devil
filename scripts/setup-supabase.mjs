// One-time setup of the Supabase project: players table, Resend SMTP, branded auth emails.
// Run: npm run setup:supabase   (reads .env; nothing here is sent to the browser)
import { readFileSync, readdirSync } from 'node:fs';
import { templates } from '../emails/templates.mjs';

const env = process.env;
// project ref can come from SUPABASE_URL (https://<ref>.supabase.co)
if (!env.SUPABASE_PROJECT_REF) { const u = env.SUPABASE_URL || env.VITE_SUPABASE_URL || ''; const m = u.match(/https:\/\/([a-z0-9]+)\.supabase\.co/); if (m) env.SUPABASE_PROJECT_REF = m[1]; }
const need = ['SUPABASE_ACCESS_TOKEN', 'SUPABASE_PROJECT_REF', 'RESEND_API_KEY', 'EMAIL_FROM'];
const missing = need.filter(k => !env[k]);
if (missing.length) { console.error('Missing in .env: ' + missing.join(', ') + '\nSee .env.example.'); process.exit(1); }

const site = env.SITE_URL || 'http://localhost:5173';
const m = env.EMAIL_FROM.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
const fromName = m ? m[1] : 'Girly Devil', fromEmail = m ? m[2] : env.EMAIL_FROM.trim();
const api = `https://api.supabase.com/v1/projects/${env.SUPABASE_PROJECT_REF}`;
const headers = { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' };

async function call(method, path, body) {
  const r = await fetch(api + path, { method, headers, body: JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${text.slice(0, 400)}`);
  return text;
}

console.log('1/2 Running database migrations (players, leaderboards) + row-level security…');
const dir = new URL('../supabase/migrations/', import.meta.url);
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
  console.log('   ' + f);
  await call('POST', '/database/query', { query: readFileSync(new URL(f, dir), 'utf8') });
}

console.log('2/2 Configuring auth: email confirmation, Resend SMTP, branded templates…');
await call('PATCH', '/config/auth', {
  site_url: site,
  uri_allow_list: [site, site.replace(/\/$/, '') + '/**', 'http://localhost:5173/**', 'http://localhost:5174/**'].join(','),
  mailer_autoconfirm: true, // email verification off for now (no emails sent); set false to turn it back on
  smtp_host: 'smtp.resend.com', smtp_port: '465', smtp_user: 'resend', smtp_pass: env.RESEND_API_KEY,
  smtp_admin_email: fromEmail, smtp_sender_name: fromName,
  mailer_subjects_confirmation: templates.confirmation.subject, mailer_templates_confirmation_content: templates.confirmation.html,
  mailer_subjects_recovery: templates.recovery.subject, mailer_templates_recovery_content: templates.recovery.html,
  mailer_subjects_email_change: templates.email_change.subject, mailer_templates_email_change_content: templates.email_change.html,
  mailer_subjects_magic_link: templates.magic_link.subject, mailer_templates_magic_link_content: templates.magic_link.html,
});
console.log(`Done. Emails will come from "${fromName} <${fromEmail}>", links point to ${site}`);
