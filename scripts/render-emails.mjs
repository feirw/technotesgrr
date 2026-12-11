/**
 * Φτιάχνει όλα τα email templates από ένα κοινό layout.
 * Τρέξε: bun scripts/render-emails.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assetDir = join(root, 'frontend', 'public', 'email');
const templateDir = join(root, 'supabase', 'email-templates');
const SITE = 'https://www.technotes.gr';

function button(href, label) {
  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0;">
  <tr>
    <td bgcolor="#f07f97" style="background:#f07f97;border-radius:16px;">
      <a href="${href}" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:800;line-height:1.2;color:#ffffff;text-decoration:none;border-radius:16px;">${label}</a>
    </td>
  </tr>
</table>`;
}

function otp(token) {
  // Τα κουτάκια είναι αληθινό κείμενο. Από κάτω μένει και ολόκληρος ο κωδικός,
  // ώστε να γίνεται αντιγραφή και αυτόματη συμπλήρωση.
  const cells = Array.from({ length: 8 }, (_, index) => {
    return `{{ if gt (len .Token) ${index} }}<td class="otp" bgcolor="#fff5f8" align="center" width="40" height="48" style="width:40px;height:48px;background:#fff5f8;border:3px solid #f07f97;font-family:'Press Start 2P',Courier New,Courier,monospace;font-size:16px;line-height:48px;color:#2d1c48;text-align:center;">{{ slice .Token ${index} ${index + 1} }}</td><td width="8" style="font-size:0;line-height:0;">&nbsp;</td>{{ end }}`;
  }).join('');
  return `
<p class="text" style="margin:0 0 8px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#2d1c48;">Κωδικός</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table>
<p class="text" style="margin:12px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#2d1c48;">Για αντιγραφή: <span class="otp" style="font-family:Courier New,Courier,monospace;font-size:20px;font-weight:700;letter-spacing:2px;">${token}</span></p>`;
}

function layout({ preheader, heading, paragraphs, cta, code, extra, footnote }) {
  const body = paragraphs
    .map(
      (paragraph) =>
        `<p class="text" style="margin:0 0 16px 0;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#2d1c48;">${paragraph}</p>`
    )
    .join('');
  return `<!DOCTYPE html>
<html lang="el">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light dark" />
    <meta name="supported-color-schemes" content="light dark" />
    <title>${heading}</title>
    <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&amp;display=swap" rel="stylesheet" />
    <style>
      @media (prefers-color-scheme: dark) {
        .page { background:#2d1c48 !important; }
        .card { background:#3a2658 !important; border-color:#f07f97 !important; }
        .text, .heading { color:#faf5ef !important; }
        .muted { color:#ffc4d6 !important; }
        .otp { background:#2d1c48 !important; color:#fff5f8 !important; border-color:#f07f97 !important; }
      }
    </style>
  </head>
  <body class="page" style="margin:0;padding:0;background:#fff5f8;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="page" style="background:#fff5f8;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="card" style="max-width:600px;background:#ffffff;border:2px solid #f07f97;border-radius:24px;">
            <tr>
              <td style="padding:18px 24px;background:#ff97b2;border-radius:22px 22px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:800;color:#2d1c48;">technotesgr</td>
            </tr>
            <tr>
              <td style="padding:20px 24px 8px 24px;">
                <h1 class="heading" style="margin:0 0 12px 0;font-family:Arial,Helvetica,sans-serif;font-size:22px;line-height:1.35;color:#2d1c48;">${heading}</h1>
                ${body}
                ${code ? otp(code) : ''}
                ${extra || ''}
              </td>
            </tr>
            ${
              cta
                ? `<tr><td style="padding:8px 24px 8px 24px;">${button(cta.href, cta.label)}</td></tr>
            <tr><td class="muted" style="padding:8px 24px 0 24px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:#6b7280;">Αν το κουμπί δεν ανοίγει, αντίγραψε αυτόν τον σύνδεσμο:<br /><a href="${cta.href}" style="color:#e06d88;word-break:break-all;">${cta.href}</a></td></tr>`
                : ''
            }
            <tr>
              <td class="muted" style="padding:20px 24px 24px 24px;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:#6b7280;">
                ${footnote}<br />technotesgr · <a href="${SITE}" style="color:#e06d88;">www.technotes.gr</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;
}

function plain({ heading, lines, link, code, footnote }) {
  return [heading, '', ...lines, code ? `\nΚωδικός: ${code}` : '', link ? `\n${link}` : '', '', footnote, 'technotesgr · https://www.technotes.gr']
    .filter((line) => line !== undefined)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

const signupUrl = '{{ .SiteURL }}/verify-email?token_hash={{ .TokenHash }}&type=signup';
const recoveryUrl = '{{ .SiteURL }}/reset-password?token_hash={{ .TokenHash }}&type=recovery';
const magicUrl = '{{ .SiteURL }}/verify-email?token_hash={{ .TokenHash }}&type=magiclink';
const inviteUrl = '{{ .SiteURL }}/verify-email?token_hash={{ .TokenHash }}&type=invite';

const emails = [
  {
    file: 'confirmation',
    subject: 'Επιβεβαίωσε το email σου στο technotesgr',
    heading: 'Καλώς ήρθες στο technotesgr',
    preheader: 'Επιβεβαίωσε το email σου για να ανοίξεις τον λογαριασμό σου.',
    paragraphs: [
      'Ο λογαριασμός σου είναι σχεδόν έτοιμος. Πάτα το κουμπί για να επιβεβαιώσεις το email σου.',
      'Άνοιξες το email από άλλη συσκευή; Γράψε τον κωδικό στη σελίδα επιβεβαίωσης.',
    ],
    cta: { href: signupUrl, label: 'Επιβεβαίωση email' },
    code: '{{ .Token }}',
    footnote: 'Αν δεν έφτιαξες εσύ λογαριασμό, αγνόησε αυτό το μήνυμα.',
    plainLines: ['Ο λογαριασμός σου είναι σχεδόν έτοιμος. Άνοιξε τον σύνδεσμο για να επιβεβαιώσεις το email σου.'],
  },
  {
    file: 'recovery',
    subject: 'Επαναφορά κωδικού στο technotesgr',
    heading: 'Νέος κωδικός',
    preheader: 'Ζήτησες νέο κωδικό για τον λογαριασμό σου.',
    paragraphs: [
      'Λάβαμε αίτημα επαναφοράς. Πάτα τον σύνδεσμο για να ορίσεις εσύ τον νέο κωδικό. Ισχύει για 1 ώρα.',
    ],
    cta: { href: recoveryUrl, label: 'Άλλαξε τον κωδικό' },
    footnote: 'Αν δεν το ζήτησες εσύ, αγνόησε το μήνυμα. Ο κωδικός δεν αλλάζει αν δεν πατήσεις τον σύνδεσμο.',
    plainLines: [
      'Ζήτησες νέο κωδικό. Άνοιξε τον σύνδεσμο για να ορίσεις εσύ τον νέο κωδικό. Ισχύει για 1 ώρα.',
    ],
  },
  {
    file: 'email-change',
    subject: 'Επιβεβαίωση αλλαγής email στο technotesgr',
    heading: 'Αλλαγή email',
    preheader: 'Επιβεβαίωσε την αλλαγή του email του λογαριασμού σου.',
    paragraphs: [
      'Ζητήθηκε αλλαγή από <strong>{{ .Email }}</strong> σε <strong>{{ .NewEmail }}</strong>. Η αλλαγή ολοκληρώνεται όταν πατηθεί ο σύνδεσμος και στα δύο email. Ισχύει για 1 ώρα.',
    ],
    cta: { href: '{{ .ConfirmationURL }}', label: 'Επιβεβαίωση αλλαγής' },
    code: '{{ .Token }}',
    footnote: 'Αν δεν το ζήτησες εσύ, αγνόησε το μήνυμα και άλλαξε τον κωδικό σου.',
    plainLines: ['Ζητήθηκε αλλαγή email από {{ .Email }} σε {{ .NewEmail }}.'],
  },
  {
    file: 'magic-link',
    subject: 'Σύνδεσμος εισόδου στο technotesgr',
    heading: 'Σύνδεση χωρίς κωδικό',
    preheader: 'Ο σύνδεσμος εισόδου για τον λογαριασμό σου.',
    paragraphs: ['Πάτα το κουμπί για να συνδεθείς. Αν σου ζητηθεί κωδικός, γράψε τα ψηφία παρακάτω.'],
    cta: { href: magicUrl, label: 'Σύνδεση' },
    code: '{{ .Token }}',
    footnote: 'Αν δεν ζήτησες σύνδεση, αγνόησε αυτό το μήνυμα.',
    plainLines: ['Πάτα τον σύνδεσμο για να συνδεθείς.'],
  },
  {
    file: 'invite',
    subject: 'Πρόσκληση στον λογαριασμό σου στο technotesgr',
    heading: 'Έχεις πρόσκληση',
    preheader: 'Ολοκλήρωσε την πρόσκληση για τον λογαριασμό σου.',
    paragraphs: ['Κάποιος σε πρόσθεσε στο technotesgr. Πάτα το κουμπί για να ορίσεις τον λογαριασμό σου.'],
    cta: { href: inviteUrl, label: 'Αποδοχή πρόσκλησης' },
    code: '{{ .Token }}',
    footnote: 'Αν δεν περίμενες πρόσκληση, αγνόησε αυτό το μήνυμα.',
    plainLines: ['Άνοιξε τον σύνδεσμο για να ολοκληρώσεις την πρόσκληση.'],
  },
  {
    file: 'reauthentication',
    subject: 'Κωδικός επιβεβαίωσης technotesgr',
    heading: 'Επιβεβαίωσε ότι είσαι εσύ',
    preheader: 'Ο κωδικός για μια ευαίσθητη ενέργεια στον λογαριασμό σου.',
    paragraphs: ['Χρησιμοποίησε αυτόν τον κωδικό για να συνεχίσεις. Μην τον στείλεις σε κανέναν.'],
    code: '{{ .Token }}',
    footnote: 'Αν δεν ξεκίνησες εσύ αυτή την ενέργεια, άλλαξε τον κωδικό σου.',
    plainLines: ['Χρησιμοποίησε τον κωδικό για να συνεχίσεις. Μην τον στείλεις σε κανέναν.'],
  },
];

mkdirSync(assetDir, { recursive: true });
mkdirSync(templateDir, { recursive: true });

const subjects = [];
const previewCards = [];
for (const email of emails) {
  const html = layout(email);
  const text = plain({
    heading: email.heading,
    lines: email.plainLines,
    link: email.cta?.href,
    code: email.code,
    footnote: email.footnote,
  });
  if (Buffer.byteLength(html) > 100 * 1024) {
    throw new Error(`${email.file}.html is over 100KB`);
  }
  writeFileSync(join(templateDir, `${email.file}.html`), html);
  writeFileSync(join(templateDir, `${email.file}.txt`), text);
  subjects.push(`${email.file}: ${email.subject}`);
  writeFileSync(join(assetDir, `${email.file}.html`), html);
  previewCards.push(
    `<section style="margin:0 0 28px;"><h2 style="font-family:Arial,sans-serif;color:#2d1c48;">${email.subject}</h2><iframe title="${email.heading}" src="./${email.file}.html" style="width:min(640px,100%);height:720px;border:2px solid #f07f97;border-radius:16px;background:#fff;"></iframe></section>`
  );
}

const preview = `<!DOCTYPE html><html lang="el"><head><meta charset="utf-8"><title>Προεπισκόπηση emails technotesgr</title></head><body style="margin:24px;background:#fff5f8;font-family:Arial,sans-serif;color:#2d1c48;"><h1>Προεπισκόπηση emails</h1><ol><li>Τρέξε <code>bun scripts/render-emails.mjs</code>.</li><li>Στο Supabase → Authentication → Emails, επικόλλησε το HTML κάθε αρχείου από <code>supabase/email-templates</code> και το θέμα από τη λίστα. Μην αλλάξεις τα <code>{{ .Token }}</code> και τα links.</li><li>Άφησε τον ίδιο αποστολέα. Για δοκιμή χρησιμοποίησε το «Send test email» του dashboard ή κάνε εγγραφή με δικό σου inbox.</li></ol><p>Θέματα:</p><ul>${subjects
  .map((line) => `<li>${line}</li>`)
  .join('')}</ul>${previewCards.join('')}</body></html>`;
writeFileSync(join(assetDir, 'preview.html'), preview);
writeFileSync(join(templateDir, 'subjects.txt'), `${subjects.join('\n')}\n`);

console.log(`emails: ${emails.length}`);
