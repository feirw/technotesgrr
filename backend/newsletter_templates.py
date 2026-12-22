"""HTML and plain-text newsletter templates. Inline CSS for Gmail, Outlook and Apple Mail."""

from __future__ import annotations

import html
from typing import Any, Mapping

CONSENT_TEXT_VERSION = "newsletter-2026-12-v1"
CONSENT_TEXT = (
    "Θέλω να λαμβάνω το μηνιαίο newsletter του Technotes με νέα, συμβουλές και υλικό "
    "προετοιμασίας για τις Πανελλήνιες Πληροφορικής. Μπορώ να διαγραφώ όποτε θέλω."
)

PLACEHOLDER_NOTE = "[PLACEHOLDER]"


def _e(value: Any) -> str:
    return html.escape("" if value is None else str(value), quote=True)


def company_block(company_name: str, company_address: str) -> tuple[str, str]:
    name = company_name.strip() or f"{PLACEHOLDER_NOTE} επωνυμία"
    address = company_address.strip() or f"{PLACEHOLDER_NOTE} ταχυδρομική διεύθυνση"
    return name, address


def _button(url: str, label: str) -> str:
    return (
        f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;">'
        f'<tr><td align="center" bgcolor="#e06d88" style="border-radius:12px;">'
        f'<a href="{_e(url)}" style="display:inline-block;padding:12px 22px;font-family:Arial,Helvetica,sans-serif;'
        f'font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">{_e(label)}</a>'
        f"</td></tr></table>"
    )


def wrap_html(
    *,
    preheader: str,
    title: str,
    body_html: str,
    site_url: str,
    logo_url: str,
    unsubscribe_url: str | None,
    company_name: str,
    company_address: str,
) -> str:
    name, address = company_block(company_name, company_address)
    unsub = ""
    if unsubscribe_url:
        unsub = (
            f'<p style="margin:12px 0 0;font-size:13px;line-height:1.5;color:#4b3b55;">'
            f'<a href="{_e(unsubscribe_url)}" style="color:#8a3d55;text-decoration:underline;">Διαγραφή από το newsletter</a>'
            f"</p>"
        )
    return f"""<!DOCTYPE html>
<html lang="el">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>{_e(title)}</title>
</head>
<body style="margin:0;padding:0;background:#faf5ef;color:#2d1c48;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">{_e(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf5ef;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;">
          <tr>
            <td style="padding:24px 24px 8px;font-family:Arial,Helvetica,sans-serif;">
              <img src="{_e(logo_url)}" width="48" height="48" alt="Technotes" style="display:block;border:0;outline:none;">
              <p style="margin:12px 0 0;font-size:14px;font-weight:bold;color:#2d1c48;">Technotes</p>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 24px 24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#2d1c48;">
              {body_html}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 24px 24px;border-top:1px solid #f0d5de;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:#4b3b55;">
              <p style="margin:0;">{_e(name)}</p>
              <p style="margin:4px 0 0;">{_e(address)}</p>
              <p style="margin:8px 0 0;"><a href="{_e(site_url)}" style="color:#8a3d55;">technotes.gr</a></p>
              {unsub}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def wrap_text(
    *,
    body: str,
    site_url: str,
    unsubscribe_url: str | None,
    company_name: str,
    company_address: str,
) -> str:
    name, address = company_block(company_name, company_address)
    lines = [body.strip(), "", name, address, site_url]
    if unsubscribe_url:
        lines.extend(["", f"Διαγραφή: {unsubscribe_url}"])
    return "\n".join(lines) + "\n"


def confirmation_email(*, confirm_url: str, first_name: str | None, **brand: str) -> tuple[str, str, str]:
    hello = f"Γεια σου {first_name}," if first_name else "Γεια σου,"
    subject = "Επιβεβαίωσε το newsletter του Technotes"
    preheader = "Πάτα το κουμπί στη σελίδα για να ολοκληρωθεί η εγγραφή."
    body_html = f"""
      <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;color:#2d1c48;">Επιβεβαίωσε την εγγραφή σου</h1>
      <p style="margin:0 0 12px;">{_e(hello)}</p>
      <p style="margin:0 0 12px;">Ζήτησες το μηνιαίο newsletter του Technotes για τις Πανελλήνιες Πληροφορικής. Για να ολοκληρωθεί η εγγραφή, άνοιξε τον σύνδεσμο και πάτα το κουμπί επιβεβαίωσης.</p>
      {_button(confirm_url, "Άνοιγμα σελίδας επιβεβαίωσης")}
      <p style="margin:0;">Αν δεν έκανες εσύ αυτή την αίτηση, αγνόησε αυτό το μήνυμα. Δεν θα σε γράψουμε στη λίστα.</p>
    """
    text = (
        f"{hello}\n\n"
        "Ζήτησες το μηνιαίο newsletter του Technotes για τις Πανελλήνιες Πληροφορικής.\n"
        "Άνοιξε τον σύνδεσμο και πάτα το κουμπί επιβεβαίωσης:\n"
        f"{confirm_url}\n\n"
        "Αν δεν έκανες εσύ αυτή την αίτηση, αγνόησε αυτό το μήνυμα.\n"
    )
    html_out = wrap_html(preheader=preheader, title=subject, body_html=body_html, unsubscribe_url=None, **brand)
    text_out = wrap_text(body=text, unsubscribe_url=None, site_url=brand["site_url"], company_name=brand["company_name"], company_address=brand["company_address"])
    return subject, html_out, text_out


def welcome_email(*, first_name: str | None, unsubscribe_url: str, **brand: str) -> tuple[str, str, str]:
    hello = f"Γεια σου {first_name}," if first_name else "Γεια σου,"
    subject = "Καλώς ήρθες στο newsletter του Technotes"
    preheader = "Μία φορά τον μήνα: νέα, συμβουλές και υλικό προετοιμασίας."
    body_html = f"""
      <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;color:#2d1c48;">Η εγγραφή ολοκληρώθηκε</h1>
      <p style="margin:0 0 12px;">{_e(hello)}</p>
      <p style="margin:0 0 12px;">Από εδώ και πέρα θα σου στέλνω μία φορά τον μήνα νέα, συμβουλές και υλικό προετοιμασίας για τις Πανελλήνιες Πληροφορικής.</p>
      <p style="margin:0 0 12px;">Το site μένει στο <a href="{_e(brand["site_url"])}" style="color:#8a3d55;">technotes.gr</a>. Αν θέλεις να σταματήσεις τα email, χρησιμοποίησε τον σύνδεσμο διαγραφής στο τέλος.</p>
    """
    text = (
        f"{hello}\n\n"
        "Η εγγραφή στο newsletter ολοκληρώθηκε.\n"
        "Θα λαμβάνεις μία φορά τον μήνα νέα, συμβουλές και υλικό προετοιμασίας για τις Πανελλήνιες Πληροφορικής.\n"
        f"{brand['site_url']}\n"
    )
    html_out = wrap_html(
        preheader=preheader,
        title=subject,
        body_html=body_html,
        unsubscribe_url=unsubscribe_url,
        **brand,
    )
    text_out = wrap_text(
        body=text,
        unsubscribe_url=unsubscribe_url,
        site_url=brand["site_url"],
        company_name=brand["company_name"],
        company_address=brand["company_address"],
    )
    return subject, html_out, text_out


def campaign_email(
    *,
    subject: str,
    preheader: str,
    content: Mapping[str, Any],
    unsubscribe_url: str,
    first_name: str | None,
    **brand: str,
) -> tuple[str, str]:
    hello = f"Γεια σου {first_name}," if first_name else "Γεια σου,"
    headline = str(content.get("headline") or subject)
    intro = str(content.get("intro") or "")
    story = content.get("story") if isinstance(content.get("story"), dict) else {}
    items = content.get("items") if isinstance(content.get("items"), list) else []
    closing = str(content.get("closing") or "")

    story_html = ""
    if story:
        image = ""
        if story.get("image_url"):
            image = (
                f'<img src="{_e(story.get("image_url"))}" alt="{_e(story.get("image_alt") or "")}" '
                f'width="552" style="display:block;width:100%;max-width:552px;height:auto;border:0;margin:12px 0;">'
            )
        button = ""
        if story.get("button_url") and story.get("button_label"):
            button = _button(str(story.get("button_url")), str(story.get("button_label")))
        story_html = f"""
          <h2 style="margin:20px 0 8px;font-size:20px;color:#2d1c48;">{_e(story.get("title") or "")}</h2>
          {image}
          <p style="margin:0 0 12px;">{_e(story.get("body") or "")}</p>
          {button}
        """

    items_html = []
    text_items = []
    for item in items[:3]:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title") or "")
        body = str(item.get("body") or "")
        url = str(item.get("url") or "")
        link = f' <a href="{_e(url)}" style="color:#8a3d55;">Δες περισσότερα</a>' if url else ""
        items_html.append(
            f'<h3 style="margin:16px 0 6px;font-size:17px;color:#2d1c48;">{_e(title)}</h3>'
            f'<p style="margin:0;">{_e(body)}{link}</p>'
        )
        extra = f" {url}" if url else ""
        text_items.append(f"{title}\n{body}{extra}")

    body_html = f"""
      <h1 style="margin:0 0 12px;font-size:24px;line-height:1.3;color:#2d1c48;">{_e(headline)}</h1>
      <p style="margin:0 0 12px;">{_e(hello)}</p>
      <p style="margin:0 0 12px;">{_e(intro)}</p>
      {story_html}
      {''.join(items_html)}
      <p style="margin:20px 0 0;">{_e(closing)}</p>
    """
    text = "\n\n".join(
        part
        for part in [headline, hello, intro, str(story.get("title") or ""), str(story.get("body") or ""), *text_items, closing]
        if part
    )
    html_out = wrap_html(
        preheader=preheader,
        title=subject,
        body_html=body_html,
        unsubscribe_url=unsubscribe_url,
        **brand,
    )
    return html_out, wrap_text(
        body=text,
        unsubscribe_url=unsubscribe_url,
        site_url=brand["site_url"],
        company_name=brand["company_name"],
        company_address=brand["company_address"],
    )


SAMPLE_CAMPAIGN = {
    "subject": "Το μηνιαίο σημείωμα για την Πληροφορική",
    "preheader": "Νέα του site και υλικό για επανάληψη, χωρίς ημερομηνίες που δεν έχουν επιβεβαιωθεί.",
    "content": {
        "headline": "Τι αξίζει να κοιτάξεις αυτόν τον μήνα",
        "intro": "Σου γράφω σύντομα, για να ξέρεις πού θα βρεις υλικό στο Technotes. Όπου λείπει επίσημη πληροφορία, μένει placeholder.",
        "story": {
            "title": "[PLACEHOLDER] Κύριο θέμα του μήνα",
            "body": "[PLACEHOLDER] Εδώ μπαίνει πραγματικό νέο ή συμβουλή προετοιμασίας. Δεν συμπληρώνω ημερομηνίες εξετάσεων, αλλαγές ύλης ή στατιστικά.",
            "image_url": "https://www.technotes.gr/images/brand/logo.png",
            "image_alt": "Λογότυπο Technotes",
            "button_label": "Άνοιγμα Προετοιμασίας",
            "button_url": "https://www.technotes.gr/proetoimasia",
        },
        "items": [
            {
                "title": "Quiz για επανάληψη",
                "body": "Μπορείς να λύσεις ερωτήσεις ανά κεφάλαιο και να συνεχίσεις από εκεί που έμεινες.",
                "url": "https://www.technotes.gr/quiz",
            },
            {
                "title": "Παλιά θέματα",
                "body": "Τα θέματα μένουν διαθέσιμα στη σελίδα με τα PDF.",
                "url": "https://www.technotes.gr/paliathemata",
            },
            {
                "title": "[PLACEHOLDER] Ανακοίνωση μήνα",
                "body": "[PLACEHOLDER] Πρόσθεσε μόνο ανακοίνωση που έχεις ελέγξει.",
                "url": "https://www.technotes.gr/announcements",
            },
        ],
        "closing": "Αν κάτι στο site δεν δουλεύει όπως πρέπει, πες μου από τα social του Technotes.",
    },
}

SUBJECT_SUGGESTIONS = [
    {
        "subject": "Το μηνιαίο σημείωμα για την Πληροφορική",
        "preheader": "Νέα του site και υλικό επανάληψης, σε λίγα λεπτά.",
    },
    {
        "subject": "Υλικό προετοιμασίας για αυτόν τον μήνα",
        "preheader": "Quiz, θέματα και σημειώσεις, χωρίς περιττά.",
    },
    {
        "subject": "Μια σύντομη υπενθύμιση για την επανάληψη",
        "preheader": "Πού θα βρεις τα εργαλεία του Technotes.",
    },
    {
        "subject": "Νέα από το Technotes",
        "preheader": "Μόνο ό,τι έχει ενημερωθεί στο site.",
    },
    {
        "subject": "Για σένα και για τον γονέα που σε στηρίζει",
        "preheader": "Απλές συμβουλές προετοιμασίας, χωρίς υποσχέσεις για βαθμούς.",
    },
]
