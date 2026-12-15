// Auth email templates in the game's style (dark gothic). Supabase fills the {{ ... }} Go-template variables.
// Table layout + inline styles so they render in Gmail, Outlook and Apple Mail.

const NAME = '{{ if .Data.display_name }}{{ .Data.display_name }}{{ else }}stranger{{ end }}';
const SERIF = "'Cinzel',Georgia,'Times New Roman',serif";
const SANS = "'Inter','Segoe UI',Arial,sans-serif";
const GOTH = "'Pirata One','Cinzel',Georgia,serif";

function layout({ preheader, kicker, title, body, cta, ps, accent = '#d0142f' }) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Inter:wght@400;600&family=Pirata+One&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:#050304;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#050304;background-image:radial-gradient(ellipse at 50% 0%,#3a0710 0%,#050304 60%);">
<tr><td align="center" style="padding:40px 14px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
    <tr><td align="center" style="padding:0 0 22px;">
      <div style="font-family:${GOTH};font-size:46px;line-height:1;color:${accent};text-shadow:0 0 18px rgba(208,20,47,.45);">Girly Devil</div>
      <div style="font-family:${SERIF};font-size:11px;letter-spacing:5px;color:#8f8286;padding-top:10px;">EVERY FLOOR IS A LIE</div>
    </td></tr>
    <tr><td style="background:#0d0a0c;border:1px solid #241c1f;border-top:2px solid ${accent};">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="padding:34px 38px 6px;">
          <div style="font-family:${SERIF};font-size:11px;letter-spacing:4px;color:${accent};font-weight:700;">${kicker}</div>
          <div style="font-family:${SERIF};font-size:24px;line-height:1.3;letter-spacing:1px;color:#f3e9ea;font-weight:700;padding-top:10px;">${title}</div>
        </td></tr>
        <tr><td style="padding:18px 38px 8px;font-family:${SANS};font-size:16px;line-height:1.65;color:#c9bec1;">
          ${body}
        </td></tr>
        ${cta ? `<tr><td style="padding:18px 38px 6px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td align="center" bgcolor="${accent}" style="background-color:${accent};">
              <a href="${cta.url}" target="_blank" style="display:inline-block;padding:16px 34px;font-family:${SERIF};font-size:14px;letter-spacing:3px;font-weight:700;color:#ffffff;text-decoration:none;">${cta.label}</a>
            </td></tr></table>
        </td></tr>
        <tr><td style="padding:18px 38px 4px;font-family:${SANS};font-size:12px;line-height:1.6;color:#7d7175;">
          Button not working? Paste this into your browser:<br><a href="${cta.url}" style="color:#e05a6b;word-break:break-all;">${cta.url}</a>
        </td></tr>` : ''}
        <tr><td style="padding:22px 38px 34px;">
          <div style="border-left:2px solid #3a2a2f;padding:4px 0 4px 14px;font-family:${SANS};font-size:13px;line-height:1.6;color:#8f8286;font-style:italic;">${ps}</div>
        </td></tr>
      </table>
    </td></tr>
    <tr><td align="center" style="padding:24px 10px 0;font-family:${SANS};font-size:11px;line-height:1.7;color:#5e5357;">
      You received this because this address was used on Girly Devil.<br>The spikes miss you.
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

export const templates = {
  confirmation: {
    subject: 'Verify your email. The pit is waiting.',
    html: layout({
      preheader: 'One click and the trolling begins.',
      kicker: 'VERIFY YOUR EMAIL', title: 'One step before the fall',
      body: `<p style="margin:0 0 14px;">Hello <b style="color:#f3e9ea;">${NAME}</b>,</p>
        <p style="margin:0 0 14px;">You signed up for <b style="color:#f3e9ea;">Girly Devil</b>, the platformer where floors lie, doors run away and I stay perfectly calm about it.</p>
        <p style="margin:0;">Verify your email so I can keep a record of every death you collect.</p>`,
      cta: { url: '{{ .ConfirmationURL }}', label: 'VERIFY EMAIL' },
      ps: "Didn't sign up? Then someone is trolling you. Very on brand. Ignore this email.",
    }),
  },
  recovery: {
    subject: 'Forgot your password? Iconic.',
    html: layout({
      preheader: "Reset it here. I won't tell anyone.",
      kicker: 'PASSWORD RESET', title: 'Forgot your password? Iconic.',
      body: `<p style="margin:0 0 14px;">Hello <b style="color:#f3e9ea;">${NAME}</b>,</p>
        <p style="margin:0 0 14px;">Someone (you, probably) asked to reset the password for <b style="color:#f3e9ea;">{{ .Email }}</b>.</p>
        <p style="margin:0;">Pick a new one. Make it stronger than your trust in my floors.</p>`,
      cta: { url: '{{ .ConfirmationURL }}', label: 'RESET PASSWORD' },
      ps: "Didn't ask for this? Ignore it and your password stays the same. Nothing happens. Unlike in my levels.",
    }),
  },
  email_change: {
    subject: 'Confirm your new email',
    html: layout({
      preheader: 'Confirm your new email address.',
      kicker: 'EMAIL CHANGE', title: 'New email, who dis?',
      body: `<p style="margin:0 0 14px;">Hello <b style="color:#f3e9ea;">${NAME}</b>,</p>
        <p style="margin:0;">Confirm that you want to switch from <b style="color:#f3e9ea;">{{ .Email }}</b> to <b style="color:#f3e9ea;">{{ .NewEmail }}</b>.</p>`,
      cta: { url: '{{ .ConfirmationURL }}', label: 'CONFIRM EMAIL' },
      ps: 'Not you? Ignore this and nothing changes.',
    }),
  },
  magic_link: {
    subject: 'Your sign-in link',
    html: layout({
      preheader: 'One click to sign in. No password, no drama.',
      kicker: 'SIGN IN', title: 'Your way back in',
      body: `<p style="margin:0 0 14px;">Hello <b style="color:#f3e9ea;">${NAME}</b>,</p><p style="margin:0;">Use the button below to sign straight in. It works once, like my patience.</p>`,
      cta: { url: '{{ .ConfirmationURL }}', label: 'SIGN IN' },
      ps: "Didn't ask for this? Ignore it. Nobody gets in.",
    }),
  },
};
