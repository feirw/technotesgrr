// HTML και απλό κείμενο για τα email του newsletter. Inline CSS για Gmail, Outlook και Apple Mail.

export const CONSENT_TEXT_VERSION = 'newsletter-2026-12-v1';
export const CONSENT_TEXT =
  'Θέλω να λαμβάνω το μηνιαίο newsletter του Technotes με νέα, συμβουλές και υλικό ' +
  'προετοιμασίας για τις Πανελλήνιες Πληροφορικής. Μπορώ να διαγραφώ όποτε θέλω.';

const PLACEHOLDER_NOTE = '[PLACEHOLDER]';

export type Brand = {
  siteUrl: string;
  logoUrl: string;
  companyName: string;
  companyAddress: string;
};

export type CampaignContent = {
  headline?: string;
  intro?: string;
  story?: {
    title?: string;
    body?: string;
    image_url?: string;
    image_alt?: string;
    button_label?: string;
    button_url?: string;
  };
  items?: Array<{ title?: string; body?: string; url?: string }>;
  closing?: string;
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

const e = escapeHtml;

/** Μόνο http(s) σύνδεσμοι μπαίνουν σε href/src, ώστε να μη χωράει javascript: κ.λπ. */
export function safeUrl(value: unknown): string {
  const raw = String(value ?? '').trim();
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : '';
  } catch {
    return '';
  }
}

function companyBlock(brand: Brand): [string, string] {
  const name = brand.companyName.trim() || `${PLACEHOLDER_NOTE} επωνυμία`;
  const address = brand.companyAddress.trim() || `${PLACEHOLDER_NOTE} ταχυδρομική διεύθυνση`;
  return [name, address];
}

function button(url: string, label: string): string {
  return (
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;">' +
    '<tr><td align="center" bgcolor="#e06d88" style="border-radius:12px;">' +
    `<a href="${e(url)}" style="display:inline-block;padding:12px 22px;font-family:Arial,Helvetica,sans-serif;` +
    `font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">${e(label)}</a>` +
    '</td></tr></table>'
  );
}

function wrapHtml(opts: {
  preheader: string;
  title: string;
  bodyHtml: string;
  unsubscribeUrl: string | null;
  brand: Brand;
}): string {
  const [name, address] = companyBlock(opts.brand);
  const unsub = opts.unsubscribeUrl
    ? '<p style="margin:12px 0 0;font-size:13px;line-height:1.5;color:#4b3b55;">' +
      `<a href="${e(opts.unsubscribeUrl)}" style="color:#8a3d55;text-decoration:underline;">Διαγραφή από το newsletter</a>` +
      '</p>'
    : '';
  return `<!DOCTYPE html>
<html lang="el">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>${e(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background:#faf5ef;color:#2d1c48;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${e(opts.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf5ef;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;">
          <tr>
            <td style="padding:24px 24px 8px;font-family:Arial,Helvetica,sans-serif;">
              <img src="${e(opts.brand.logoUrl)}" width="48" height="48" alt="Technotes" style="display:block;border:0;outline:none;">
              <p style="margin:12px 0 0;font-size:14px;font-weight:bold;color:#2d1c48;">Technotes</p>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 24px 24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#2d1c48;">
              ${opts.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px 24px;border-top:1px solid #f0d5de;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:#4b3b55;">
              <p style="margin:0;">${e(name)}</p>
              <p style="margin:4px 0 0;">${e(address)}</p>
              <p style="margin:8px 0 0;"><a href="${e(opts.brand.siteUrl)}" style="color:#8a3d55;">technotes.gr</a></p>
              ${unsub}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function wrapText(body: string, unsubscribeUrl: string | null, brand: Brand): string {
  const [name, address] = companyBlock(brand);
  const lines = [body.trim(), '', name, address, brand.siteUrl];
  if (unsubscribeUrl) lines.push('', `Διαγραφή: ${unsubscribeUrl}`);
  return lines.join('\n') + '\n';
}

const greeting = (firstName: string | null | undefined) =>
  firstName ? `Γεια σου ${firstName},` : 'Γεια σου,';

export type RenderedEmail = { subject: string; html: string; text: string };

export function confirmationEmail(
  confirmUrl: string,
  firstName: string | null | undefined,
  brand: Brand
): RenderedEmail {
  const hello = greeting(firstName);
  const subject = 'Επιβεβαίωσε το newsletter του Technotes';
  const bodyHtml = `
      <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;color:#2d1c48;">Επιβεβαίωσε την εγγραφή σου</h1>
      <p style="margin:0 0 12px;">${e(hello)}</p>
      <p style="margin:0 0 12px;">Ζήτησες το μηνιαίο newsletter του Technotes για τις Πανελλήνιες Πληροφορικής. Για να ολοκληρωθεί η εγγραφή, άνοιξε τον σύνδεσμο και πάτα το κουμπί επιβεβαίωσης.</p>
      ${button(confirmUrl, 'Άνοιγμα σελίδας επιβεβαίωσης')}
      <p style="margin:0;">Αν δεν έκανες εσύ αυτή την αίτηση, αγνόησε αυτό το μήνυμα. Δεν θα σε γράψουμε στη λίστα.</p>
    `;
  const text =
    `${hello}\n\n` +
    'Ζήτησες το μηνιαίο newsletter του Technotes για τις Πανελλήνιες Πληροφορικής.\n' +
    'Άνοιξε τον σύνδεσμο και πάτα το κουμπί επιβεβαίωσης:\n' +
    `${confirmUrl}\n\n` +
    'Αν δεν έκανες εσύ αυτή την αίτηση, αγνόησε αυτό το μήνυμα.\n';
  return {
    subject,
    html: wrapHtml({
      preheader: 'Πάτα το κουμπί στη σελίδα για να ολοκληρωθεί η εγγραφή.',
      title: subject,
      bodyHtml,
      unsubscribeUrl: null,
      brand,
    }),
    text: wrapText(text, null, brand),
  };
}

export function welcomeEmail(
  firstName: string | null | undefined,
  unsubscribeUrl: string,
  brand: Brand
): RenderedEmail {
  const hello = greeting(firstName);
  const subject = 'Καλώς ήρθες στο newsletter του Technotes';
  const bodyHtml = `
      <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;color:#2d1c48;">Η εγγραφή ολοκληρώθηκε</h1>
      <p style="margin:0 0 12px;">${e(hello)}</p>
      <p style="margin:0 0 12px;">Από εδώ και πέρα θα σου στέλνω μία φορά τον μήνα νέα, συμβουλές και υλικό προετοιμασίας για τις Πανελλήνιες Πληροφορικής.</p>
      <p style="margin:0 0 12px;">Το site μένει στο <a href="${e(brand.siteUrl)}" style="color:#8a3d55;">technotes.gr</a>. Αν θέλεις να σταματήσεις τα email, χρησιμοποίησε τον σύνδεσμο διαγραφής στο τέλος.</p>
    `;
  const text =
    `${hello}\n\n` +
    'Η εγγραφή στο newsletter ολοκληρώθηκε.\n' +
    'Θα λαμβάνεις μία φορά τον μήνα νέα, συμβουλές και υλικό προετοιμασίας για τις Πανελλήνιες Πληροφορικής.\n' +
    `${brand.siteUrl}\n`;
  return {
    subject,
    html: wrapHtml({
      preheader: 'Μία φορά τον μήνα: νέα, συμβουλές και υλικό προετοιμασίας.',
      title: subject,
      bodyHtml,
      unsubscribeUrl,
      brand,
    }),
    text: wrapText(text, unsubscribeUrl, brand),
  };
}

export function campaignEmail(opts: {
  subject: string;
  preheader: string;
  content: CampaignContent;
  unsubscribeUrl: string;
  firstName: string | null | undefined;
  brand: Brand;
}): { html: string; text: string } {
  const content = opts.content && typeof opts.content === 'object' ? opts.content : {};
  const hello = greeting(opts.firstName);
  const headline = String(content.headline || opts.subject);
  const intro = String(content.intro || '');
  const story = content.story && typeof content.story === 'object' ? content.story : {};
  const items = Array.isArray(content.items) ? content.items : [];
  const closing = String(content.closing || '');

  let storyHtml = '';
  if (Object.keys(story).length) {
    const imageUrl = safeUrl(story.image_url);
    const image = imageUrl
      ? `<img src="${e(imageUrl)}" alt="${e(story.image_alt || '')}" width="552" style="display:block;width:100%;max-width:552px;height:auto;border:0;margin:12px 0;">`
      : '';
    const buttonUrl = safeUrl(story.button_url);
    const btn = buttonUrl && story.button_label ? button(buttonUrl, String(story.button_label)) : '';
    storyHtml = `
          <h2 style="margin:20px 0 8px;font-size:20px;color:#2d1c48;">${e(story.title || '')}</h2>
          ${image}
          <p style="margin:0 0 12px;">${e(story.body || '')}</p>
          ${btn}
        `;
  }

  const itemsHtml: string[] = [];
  const textItems: string[] = [];
  for (const item of items.slice(0, 3)) {
    if (!item || typeof item !== 'object') continue;
    const title = String(item.title || '');
    const body = String(item.body || '');
    const url = safeUrl(item.url);
    const link = url ? ` <a href="${e(url)}" style="color:#8a3d55;">Δες περισσότερα</a>` : '';
    itemsHtml.push(
      `<h3 style="margin:16px 0 6px;font-size:17px;color:#2d1c48;">${e(title)}</h3>` +
        `<p style="margin:0;">${e(body)}${link}</p>`
    );
    textItems.push(`${title}\n${body}${url ? ` ${url}` : ''}`);
  }

  const bodyHtml = `
      <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;color:#2d1c48;">${e(headline)}</h1>
      <p style="margin:0 0 12px;">${e(hello)}</p>
      <p style="margin:0 0 12px;">${e(intro)}</p>
      ${storyHtml}
      ${itemsHtml.join('')}
      <p style="margin:20px 0 0;">${e(closing)}</p>
    `;
  const text = [
    headline,
    hello,
    intro,
    String(story.title || ''),
    String(story.body || ''),
    ...textItems,
    closing,
  ]
    .filter(Boolean)
    .join('\n\n');
  return {
    html: wrapHtml({
      preheader: opts.preheader,
      title: opts.subject,
      bodyHtml,
      unsubscribeUrl: opts.unsubscribeUrl,
      brand: opts.brand,
    }),
    text: wrapText(text, opts.unsubscribeUrl, opts.brand),
  };
}

export const SAMPLE_CAMPAIGN = {
  subject: 'Το μηνιαίο σημείωμα για την Πληροφορική',
  preheader:
    'Νέα του site και υλικό για επανάληψη, χωρίς ημερομηνίες που δεν έχουν επιβεβαιωθεί.',
  content: {
    headline: 'Τι αξίζει να κοιτάξεις αυτόν τον μήνα',
    intro:
      'Σου γράφω σύντομα, για να ξέρεις πού θα βρεις υλικό στο Technotes. Όπου λείπει επίσημη πληροφορία, μένει placeholder.',
    story: {
      title: '[PLACEHOLDER] Κύριο θέμα του μήνα',
      body: '[PLACEHOLDER] Εδώ μπαίνει πραγματικό νέο ή συμβουλή προετοιμασίας. Δεν συμπληρώνω ημερομηνίες εξετάσεων, αλλαγές ύλης ή στατιστικά.',
      image_url: 'https://www.technotes.gr/images/brand/logo.png',
      image_alt: 'Λογότυπο Technotes',
      button_label: 'Άνοιγμα Προετοιμασίας',
      button_url: 'https://www.technotes.gr/proetoimasia',
    },
    items: [
      {
        title: 'Quiz για επανάληψη',
        body: 'Μπορείς να λύσεις ερωτήσεις ανά κεφάλαιο και να συνεχίσεις από εκεί που έμεινες.',
        url: 'https://www.technotes.gr/quiz',
      },
      {
        title: 'Παλιά θέματα',
        body: 'Τα θέματα μένουν διαθέσιμα στη σελίδα με τα PDF.',
        url: 'https://www.technotes.gr/paliathemata',
      },
      {
        title: '[PLACEHOLDER] Ανακοίνωση μήνα',
        body: '[PLACEHOLDER] Πρόσθεσε μόνο ανακοίνωση που έχεις ελέγξει.',
        url: 'https://www.technotes.gr/announcements',
      },
    ],
    closing: 'Αν κάτι στο site δεν δουλεύει όπως πρέπει, πες μου από τα social του Technotes.',
  } satisfies CampaignContent,
};

export const SUBJECT_SUGGESTIONS = [
  {
    subject: 'Το μηνιαίο σημείωμα για την Πληροφορική',
    preheader: 'Νέα του site και υλικό επανάληψης, σε λίγα λεπτά.',
  },
  {
    subject: 'Υλικό προετοιμασίας για αυτόν τον μήνα',
    preheader: 'Quiz, θέματα και σημειώσεις, χωρίς περιττά.',
  },
  {
    subject: 'Μια σύντομη υπενθύμιση για την επανάληψη',
    preheader: 'Πού θα βρεις τα εργαλεία του Technotes.',
  },
  { subject: 'Νέα από το Technotes', preheader: 'Μόνο ό,τι έχει ενημερωθεί στο site.' },
  {
    subject: 'Για σένα και για τον γονέα που σε στηρίζει',
    preheader: 'Απλές συμβουλές προετοιμασίας, χωρίς υποσχέσεις για βαθμούς.',
  },
];
