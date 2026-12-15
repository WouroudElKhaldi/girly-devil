// Writes emails/preview/*.html with sample values so the templates can be opened in a browser.
import { mkdirSync, writeFileSync } from 'node:fs';
import { templates } from '../emails/templates.mjs';

const dir = new URL('../emails/preview/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const [name, t] of Object.entries(templates)) {
  const html = t.html
    .replace(/\{\{ if \.Data\.display_name \}\}\{\{ \.Data\.display_name \}\}\{\{ else \}\}cutie\{\{ end \}\}/g, 'Lina')
    .replace(/\{\{ \.ConfirmationURL \}\}/g, 'https://example.com/verify?token=abc123')
    .replace(/\{\{ \.Email \}\}/g, 'lina@example.com').replace(/\{\{ \.NewEmail \}\}/g, 'lina.new@example.com');
  writeFileSync(new URL(name + '.html', dir), html);
  console.log('emails/preview/' + name + '.html  —  ' + t.subject);
}
