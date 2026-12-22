"""Newsletter signup, confirmation, admin campaigns, sending and Resend webhooks."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import os
import re
import secrets
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, Optional

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, EmailStr, Field

from newsletter_templates import (
    CONSENT_TEXT,
    CONSENT_TEXT_VERSION,
    SAMPLE_CAMPAIGN,
    SUBJECT_SUGGESTIONS,
    campaign_email,
    confirmation_email,
    welcome_email,
)

logger = logging.getLogger("technotesgr")

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
RESEND_TEST_ADDRESSES = {
    "delivered@resend.dev",
    "bounced@resend.dev",
    "complained@resend.dev",
}
CONFIRM_TTL = timedelta(hours=48)
UNSUBSCRIBE_TTL = timedelta(days=730)
SEND_PAUSE_SECONDS = 0.6
GENERIC_SIGNUP_MESSAGE = (
    "Αν το email μπορεί να εγγραφεί, θα λάβεις μήνυμα επιβεβαίωσης. Έλεγξε και τα ανεπιθύμητα."
)

_send_lock = threading.Lock()
_sending_campaigns: set[str] = set()


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat()


def campaign_uuid(value: str) -> str:
    """Δέχεται μόνο UUID, ώστε το id να μη μπορεί να αλλάξει το φίλτρο του PostgREST."""
    try:
        return str(uuid.UUID(str(value)))
    except (ValueError, TypeError, AttributeError) as exc:
        raise HTTPException(status_code=404, detail="Η καμπάνια δεν βρέθηκε.") from exc


def parse_schedule_time(value: str) -> datetime:
    try:
        parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    except (ValueError, AttributeError) as exc:
        raise HTTPException(status_code=400, detail="Η ημερομηνία αποστολής δεν είναι έγκυρη.") from exc
    if parsed.tzinfo is None:
        raise HTTPException(status_code=400, detail="Η ημερομηνία αποστολής χρειάζεται ζώνη ώρας.")
    if parsed <= _now() + timedelta(minutes=1):
        raise HTTPException(status_code=400, detail="Η ημερομηνία αποστολής πρέπει να είναι στο μέλλον.")
    return parsed


def claim_campaign_for_sending(campaign_id: str) -> Optional[dict[str, Any]]:
    """Περνά την καμπάνια σε sending μόνο αν είναι ακόμα draft ή scheduled.

    Το φίλτρο στο PATCH κάνει την αλλαγή ατομική στη βάση, οπότε δύο workers
    ή ένα cron μαζί με χειροκίνητη αποστολή δεν μπορούν να στείλουν δύο φορές.
    """
    rows = sb_patch(
        "newsletter_campaigns",
        f"?id=eq.{campaign_id}&status=in.(draft,scheduled)",
        {"status": "sending"},
    )
    return rows[0] if rows else None


def normalize_email(value: str) -> str:
    return value.strip().lower()


def hash_token(token: str) -> str:
    secret = env("NEWSLETTER_TOKEN_SECRET")
    if secret:
        return hmac.new(secret.encode("utf-8"), token.encode("utf-8"), hashlib.sha256).hexdigest()
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def new_token() -> str:
    return secrets.token_urlsafe(32)


def env(name: str, default: str = "") -> str:
    return (os.getenv(name) or default).strip()


def site_url() -> str:
    return env("PUBLIC_SITE_URL", "https://www.technotes.gr").rstrip("/")


def brand_kwargs() -> dict[str, str]:
    base = site_url()
    return {
        "site_url": base,
        "logo_url": f"{base}/images/brand/logo.png",
        "company_name": env("NEWSLETTER_COMPANY_NAME"),
        "company_address": env("NEWSLETTER_COMPANY_ADDRESS"),
    }


def admin_emails() -> set[str]:
    return {normalize_email(part) for part in env("NEWSLETTER_ADMIN_EMAILS").split(",") if part.strip()}


def test_email() -> str:
    return normalize_email(env("NEWSLETTER_TEST_EMAIL"))


def restrict_recipients() -> bool:
    return env("NEWSLETTER_RESTRICT_RECIPIENTS", "true").lower() not in {"0", "false", "no"}


def recipient_allowed(email: str) -> bool:
    address = normalize_email(email)
    if address in RESEND_TEST_ADDRESSES:
        return True
    allowed_test = test_email()
    if allowed_test and address == allowed_test:
        return True
    return not restrict_recipients()


def supabase_headers() -> dict[str, str]:
    key = env("SUPABASE_SERVICE_ROLE_KEY")
    if not key:
        raise HTTPException(status_code=503, detail="Το newsletter δεν είναι ρυθμισμένο.")
    return {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }


def supabase_url(path: str, query: str = "") -> str:
    base = env("SUPABASE_URL").rstrip("/")
    if not base:
        raise HTTPException(status_code=503, detail="Το newsletter δεν είναι ρυθμισμένο.")
    return f"{base}/rest/v1/{path}{query}"


def sb_request(method: str, path: str, query: str = "", body: Any = None, extra_headers: Optional[dict[str, str]] = None) -> Any:
    headers = supabase_headers()
    if extra_headers:
        headers.update(extra_headers)
    data = None if body is None else json.dumps(body).encode("utf-8")
    req = urllib.request.Request(supabase_url(path, query), data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            raw = response.read().decode("utf-8")
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        logger.warning("Supabase newsletter request failed: %s %s", exc.code, detail[:300])
        raise HTTPException(status_code=502, detail="Προέκυψε εσωτερικό σφάλμα. Δοκίμασε ξανά αργότερα.") from exc


def sb_select(table: str, query: str) -> list[dict[str, Any]]:
    rows = sb_request("GET", table, query)
    return rows or []


def sb_insert(table: str, row: dict[str, Any]) -> dict[str, Any]:
    rows = sb_request("POST", table, body=row)
    return (rows or [row])[0]


def sb_patch(table: str, query: str, row: dict[str, Any]) -> list[dict[str, Any]]:
    return sb_request("PATCH", table, query, body=row) or []


def get_user_from_access_token(token: str) -> dict[str, Any]:
    base = env("SUPABASE_URL").rstrip("/")
    anon = env("SUPABASE_ANON_KEY")
    if not base or not anon:
        raise HTTPException(status_code=503, detail="Το newsletter δεν είναι ρυθμισμένο.")
    req = urllib.request.Request(
        f"{base}/auth/v1/user",
        headers={"apikey": anon, "Authorization": f"Bearer {token}"},
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise HTTPException(status_code=401, detail="Χρειάζεται σύνδεση διαχειριστή.") from exc


def require_admin(authorization: Optional[str]) -> dict[str, Any]:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Χρειάζεται σύνδεση διαχειριστή.")
    user = get_user_from_access_token(authorization.split(" ", 1)[1].strip())
    email = normalize_email(str(user.get("email") or ""))
    if not email or email not in admin_emails():
        raise HTTPException(status_code=403, detail="Δεν έχεις πρόσβαση.")
    return user


def send_resend_email(
    *,
    to_email: str,
    subject: str,
    html: str,
    text: str,
    unsubscribe_url: Optional[str] = None,
) -> str:
    if not recipient_allowed(to_email):
        raise RuntimeError("recipient_blocked")
    api_key = env("RESEND_API_KEY")
    sender = env("NEWSLETTER_FROM", "Technotes <newsletter@technotes.gr>")
    if not api_key:
        raise RuntimeError("missing_resend_key")
    payload: dict[str, Any] = {
        "from": sender,
        "to": [to_email],
        "subject": subject,
        "html": html,
        "text": text,
    }
    headers = {}
    if unsubscribe_url:
        headers["List-Unsubscribe"] = f"<{unsubscribe_url}>"
        headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click"
        payload["headers"] = headers
    req = urllib.request.Request(
        "https://api.resend.com/emails",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            data = json.loads(response.read().decode("utf-8"))
            return str(data.get("id") or "")
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        logger.warning("Resend send failed: %s %s", exc.code, detail[:300])
        raise RuntimeError("resend_failed") from exc


def find_subscriber(email: str) -> Optional[dict[str, Any]]:
    rows = sb_select("newsletter_subscribers", f"?email=eq.{urllib.parse.quote(email)}&select=*")
    return rows[0] if rows else None


def store_token(subscriber_id: str, purpose: str, ttl: timedelta) -> str:
    token = new_token()
    sb_insert(
        "newsletter_tokens",
        {
            "subscriber_id": subscriber_id,
            "purpose": purpose,
            "token_hash": hash_token(token),
            "expires_at": _iso(_now() + ttl),
        },
    )
    return token


def lookup_token(token: str, purpose: str) -> Optional[dict[str, Any]]:
    rows = sb_select(
        "newsletter_tokens",
        f"?token_hash=eq.{hash_token(token)}&purpose=eq.{purpose}&select=*",
    )
    return rows[0] if rows else None


def unsubscribe_links(subscriber_id: str) -> tuple[str, str]:
    token = store_token(subscriber_id, "unsubscribe", UNSUBSCRIBE_TTL)
    quoted = urllib.parse.quote(token)
    page = f"{site_url()}/newsletter/unsubscribe?token={quoted}"
    one_click = f"{site_url()}/api/newsletter/unsubscribe?token={quoted}"
    return page, one_click


def send_confirmation(subscriber: dict[str, Any]) -> None:
    email = subscriber["email"]
    if not recipient_allowed(email):
        logger.info("Newsletter confirmation skipped by recipient restriction")
        return
    token = store_token(subscriber["id"], "confirm", CONFIRM_TTL)
    confirm_url = f"{site_url()}/newsletter/confirm?token={urllib.parse.quote(token)}"
    subject, html, text = confirmation_email(
        confirm_url=confirm_url,
        first_name=subscriber.get("first_name"),
        **brand_kwargs(),
    )
    send_resend_email(to_email=email, subject=subject, html=html, text=text)


class SubscribeRequest(BaseModel):
    email: EmailStr
    first_name: Optional[str] = Field(default=None, max_length=80)
    consent: bool
    source: Optional[str] = Field(default="site", max_length=80)
    website: Optional[str] = Field(default="", max_length=200)


class TokenRequest(BaseModel):
    token: str = Field(min_length=20, max_length=200)


class CampaignPayload(BaseModel):
    subject: str = Field(min_length=1, max_length=180)
    preheader: str = Field(default="", max_length=180)
    content: dict[str, Any] = Field(default_factory=dict)
    scheduled_at: Optional[str] = None


class TestSendRequest(BaseModel):
    campaign_id: str


class SendRequest(BaseModel):
    confirm: bool
    expected_recipients: int = Field(ge=0)


def queue_and_send(campaign_id: str) -> None:
    with _send_lock:
        if campaign_id in _sending_campaigns:
            return
        _sending_campaigns.add(campaign_id)
    try:
        campaign = claim_campaign_for_sending(campaign_id)
        if not campaign:
            return
        try:
            _deliver_campaign(campaign_id, campaign)
        except Exception:
            logger.exception("newsletter campaign send stopped early")
            # Όσοι πήραν ήδη το email έχουν delivery με status sent, άρα μια νέα
            # αποστολή συνεχίζει από εκεί που σταμάτησε χωρίς διπλά μηνύματα.
            sb_patch("newsletter_campaigns", f"?id=eq.{campaign_id}", {"status": "draft"})
    finally:
        with _send_lock:
            _sending_campaigns.discard(campaign_id)


def _deliver_campaign(campaign_id: str, campaign: dict[str, Any]) -> None:
    subscribers = sb_select("newsletter_subscribers", "?status=eq.active&select=*")
    for subscriber in subscribers:
        existing = sb_select(
            "newsletter_deliveries",
            f"?campaign_id=eq.{campaign_id}&subscriber_id=eq.{subscriber['id']}&select=*",
        )
        if existing and existing[0]["status"] in {"sent", "delivered", "bounced", "complained"}:
            continue
        if not existing:
            try:
                sb_insert(
                    "newsletter_deliveries",
                    {
                        "campaign_id": campaign_id,
                        "subscriber_id": subscriber["id"],
                        "status": "queued",
                    },
                )
            except HTTPException:
                continue
        if not recipient_allowed(subscriber["email"]):
            sb_patch(
                "newsletter_deliveries",
                f"?campaign_id=eq.{campaign_id}&subscriber_id=eq.{subscriber['id']}",
                {"status": "skipped", "error_detail": "recipient_restricted"},
            )
            continue
        unsub_page, unsub_api = unsubscribe_links(subscriber["id"])
        html, text = campaign_email(
            subject=campaign["subject"],
            preheader=campaign.get("preheader") or "",
            content=campaign.get("content") or {},
            unsubscribe_url=unsub_page,
            first_name=subscriber.get("first_name"),
            **brand_kwargs(),
        )
        last_error = None
        message_id = ""
        for _attempt in range(3):
            try:
                message_id = send_resend_email(
                    to_email=subscriber["email"],
                    subject=campaign["subject"],
                    html=html,
                    text=text,
                    unsubscribe_url=unsub_api,
                )
                last_error = None
                break
            except Exception as exc:
                last_error = str(exc)
                time.sleep(1.5)
        sb_patch(
            "newsletter_deliveries",
            f"?campaign_id=eq.{campaign_id}&subscriber_id=eq.{subscriber['id']}",
            {
                "status": "sent" if not last_error else "failed",
                "provider_message_id": message_id or None,
                "error_detail": last_error,
            },
        )
        time.sleep(SEND_PAUSE_SECONDS)
    sb_patch(
        "newsletter_campaigns",
        f"?id=eq.{campaign_id}",
        {"status": "sent", "sent_at": _iso(_now())},
    )


def register_newsletter_routes(app: FastAPI, enforce_rate_limit: Callable[..., None]) -> None:
    @app.post("/api/newsletter/subscribe")
    def subscribe(request: Request, payload: SubscribeRequest):
        enforce_rate_limit(request, scope="newsletter_subscribe", max_requests=5, window_seconds=600)
        if payload.website:
            return {"ok": True, "message": GENERIC_SIGNUP_MESSAGE}
        if not payload.consent:
            raise HTTPException(status_code=400, detail="Χρειάζεται η συγκατάθεσή σου για την εγγραφή.")
        email = normalize_email(str(payload.email))
        if not EMAIL_RE.match(email):
            raise HTTPException(status_code=400, detail="Το email δεν είναι έγκυρο.")
        first_name = (payload.first_name or "").strip() or None
        existing = find_subscriber(email)
        if existing and existing["status"] in {"bounced", "complained"}:
            return {"ok": True, "message": GENERIC_SIGNUP_MESSAGE}
        if existing and existing["status"] == "active":
            return {"ok": True, "message": GENERIC_SIGNUP_MESSAGE}
        if existing:
            sb_patch(
                "newsletter_subscribers",
                f"?id=eq.{existing['id']}",
                {
                    "first_name": first_name,
                    "status": "pending",
                    "consent_at": _iso(_now()),
                    "consent_text_version": CONSENT_TEXT_VERSION,
                    "signup_source": payload.source or "site",
                    "unsubscribed_at": None,
                },
            )
            subscriber = {**existing, "first_name": first_name, "status": "pending"}
        else:
            subscriber = sb_insert(
                "newsletter_subscribers",
                {
                    "email": email,
                    "first_name": first_name,
                    "status": "pending",
                    "consent_at": _iso(_now()),
                    "consent_text_version": CONSENT_TEXT_VERSION,
                    "signup_source": payload.source or "site",
                },
            )
        try:
            send_confirmation(subscriber)
        except Exception:
            logger.exception("newsletter confirmation send failed")
        return {"ok": True, "message": GENERIC_SIGNUP_MESSAGE}

    @app.post("/api/newsletter/confirm")
    def confirm(payload: TokenRequest):
        row = lookup_token(payload.token, "confirm")
        if not row or row.get("used_at"):
            raise HTTPException(status_code=400, detail="Ο σύνδεσμος δεν ισχύει ή έχει ήδη χρησιμοποιηθεί.")
        expires = datetime.fromisoformat(str(row["expires_at"]).replace("Z", "+00:00"))
        if expires < _now():
            raise HTTPException(status_code=400, detail="Ο σύνδεσμος επιβεβαίωσης έχει λήξει.")
        subscribers = sb_select("newsletter_subscribers", f"?id=eq.{row['subscriber_id']}&select=*")
        if not subscribers:
            raise HTTPException(status_code=400, detail="Ο σύνδεσμος δεν ισχύει.")
        subscriber = subscribers[0]
        if subscriber["status"] in {"bounced", "complained"}:
            raise HTTPException(status_code=400, detail="Αυτό το email δεν μπορεί να ενεργοποιηθεί.")
        sb_patch(
            "newsletter_subscribers",
            f"?id=eq.{subscriber['id']}",
            {"status": "active", "confirmed_at": _iso(_now())},
        )
        sb_patch("newsletter_tokens", f"?id=eq.{row['id']}", {"used_at": _iso(_now())})
        try:
            if recipient_allowed(subscriber["email"]):
                unsub_page, unsub_api = unsubscribe_links(subscriber["id"])
                subject, html, text = welcome_email(
                    first_name=subscriber.get("first_name"),
                    unsubscribe_url=unsub_page,
                    **brand_kwargs(),
                )
                send_resend_email(
                    to_email=subscriber["email"],
                    subject=subject,
                    html=html,
                    text=text,
                    unsubscribe_url=unsub_api,
                )
        except Exception:
            logger.exception("newsletter welcome send failed")
        return {"ok": True, "message": "Η εγγραφή επιβεβαιώθηκε."}

    def _unsubscribe_with_token(token: str) -> dict[str, Any]:
        row = lookup_token(token, "unsubscribe")
        if not row:
            raise HTTPException(status_code=400, detail="Ο σύνδεσμος διαγραφής δεν ισχύει.")
        expires = datetime.fromisoformat(str(row["expires_at"]).replace("Z", "+00:00"))
        if expires < _now():
            raise HTTPException(status_code=400, detail="Ο σύνδεσμος διαγραφής έχει λήξει.")
        sb_patch(
            "newsletter_subscribers",
            f"?id=eq.{row['subscriber_id']}",
            {"status": "unsubscribed", "unsubscribed_at": _iso(_now())},
        )
        sb_patch("newsletter_tokens", f"?id=eq.{row['id']}", {"used_at": _iso(_now())})
        return {"ok": True, "message": "Διαγράφηκες από το newsletter."}

    @app.get("/api/newsletter/unsubscribe")
    def unsubscribe_link(token: str = ""):
        # Κάποιες εφαρμογές email ανοίγουν τον σύνδεσμο List-Unsubscribe στον browser.
        # Δεν διαγράφουμε με GET (τα φίλτρα spam ανοίγουν συνδέσμους), στέλνουμε στη σελίδα επιβεβαίωσης.
        target = f"{site_url()}/newsletter/unsubscribe"
        if token:
            target += f"?token={urllib.parse.quote(token)}"
        return RedirectResponse(target, status_code=303)

    @app.post("/api/newsletter/unsubscribe")
    async def unsubscribe(request: Request, token: Optional[str] = None):
        body_token = token
        content_type = request.headers.get("content-type", "")
        if not body_token and "application/json" in content_type:
            data = await request.json()
            body_token = str((data or {}).get("token") or "")
        if not body_token:
            form = await request.form()
            body_token = str(form.get("token") or form.get("List-Unsubscribe") or "")
        if not body_token:
            raise HTTPException(status_code=400, detail="Λείπει ο σύνδεσμος διαγραφής.")
        return _unsubscribe_with_token(body_token)

    @app.get("/api/newsletter/admin/meta")
    def admin_meta(authorization: Optional[str] = Header(default=None)):
        require_admin(authorization)
        active = sb_select("newsletter_subscribers", "?status=eq.active&select=id,email")
        allowed = [row for row in active if recipient_allowed(row["email"])]
        return {
            "recipient_count": len(allowed),
            "active_count": len(active),
            "consent_text": CONSENT_TEXT,
            "sample": SAMPLE_CAMPAIGN,
            "subject_suggestions": SUBJECT_SUGGESTIONS,
            "restrict_recipients": restrict_recipients(),
        }

    @app.get("/api/newsletter/admin/campaigns")
    def list_campaigns(authorization: Optional[str] = Header(default=None)):
        require_admin(authorization)
        campaigns = sb_select("newsletter_campaigns", "?select=*&order=created_at.desc")
        deliveries = sb_select("newsletter_deliveries", "?select=campaign_id,status")
        stats: dict[str, dict[str, int]] = {}
        for row in deliveries:
            bucket = stats.setdefault(row["campaign_id"], {"sent": 0, "delivered": 0, "bounced": 0, "unsubscribed": 0})
            status = row["status"]
            if status in {"sent", "delivered", "bounced", "complained"}:
                bucket["sent"] += 1
            if status == "delivered":
                bucket["delivered"] += 1
            if status in {"bounced", "complained"}:
                bucket["bounced"] += 1
        unsubscribed = sb_select("newsletter_subscribers", "?status=eq.unsubscribed&select=id")
        return {"campaigns": campaigns, "stats": stats, "unsubscribed": len(unsubscribed)}

    @app.post("/api/newsletter/admin/campaigns")
    def create_campaign(payload: CampaignPayload, authorization: Optional[str] = Header(default=None)):
        require_admin(authorization)
        row = sb_insert(
            "newsletter_campaigns",
            {
                "subject": payload.subject.strip(),
                "preheader": payload.preheader.strip(),
                "content": payload.content,
                "status": "draft",
            },
        )
        return row

    @app.put("/api/newsletter/admin/campaigns/{campaign_id}")
    def update_campaign(campaign_id: str, payload: CampaignPayload, authorization: Optional[str] = Header(default=None)):
        require_admin(authorization)
        campaign_id = campaign_uuid(campaign_id)
        rows = sb_select("newsletter_campaigns", f"?id=eq.{campaign_id}&select=*")
        if not rows:
            raise HTTPException(status_code=404, detail="Η καμπάνια δεν βρέθηκε.")
        if rows[0]["status"] not in {"draft", "scheduled"}:
            raise HTTPException(status_code=400, detail="Μπορείς να επεξεργαστείς μόνο πρόχειρη ή προγραμματισμένη καμπάνια.")
        updated = sb_patch(
            "newsletter_campaigns",
            f"?id=eq.{campaign_id}",
            {
                "subject": payload.subject.strip(),
                "preheader": payload.preheader.strip(),
                "content": payload.content,
            },
        )
        return updated[0] if updated else rows[0]

    @app.post("/api/newsletter/admin/campaigns/{campaign_id}/preview")
    def preview_campaign(campaign_id: str, authorization: Optional[str] = Header(default=None)):
        require_admin(authorization)
        campaign_id = campaign_uuid(campaign_id)
        rows = sb_select("newsletter_campaigns", f"?id=eq.{campaign_id}&select=*")
        if not rows:
            raise HTTPException(status_code=404, detail="Η καμπάνια δεν βρέθηκε.")
        campaign = rows[0]
        html, text = campaign_email(
            subject=campaign["subject"],
            preheader=campaign.get("preheader") or "",
            content=campaign.get("content") or {},
            unsubscribe_url=f"{site_url()}/newsletter/unsubscribe?token=preview",
            first_name=None,
            **brand_kwargs(),
        )
        return {"html": html, "text": text}

    @app.post("/api/newsletter/admin/campaigns/{campaign_id}/test")
    def test_send(campaign_id: str, authorization: Optional[str] = Header(default=None)):
        require_admin(authorization)
        campaign_id = campaign_uuid(campaign_id)
        target = test_email()
        if not target:
            raise HTTPException(status_code=400, detail="Δεν έχει οριστεί διεύθυνση δοκιμής.")
        rows = sb_select("newsletter_campaigns", f"?id=eq.{campaign_id}&select=*")
        if not rows:
            raise HTTPException(status_code=404, detail="Η καμπάνια δεν βρέθηκε.")
        campaign = rows[0]
        html, text = campaign_email(
            subject=f"[Δοκιμή] {campaign['subject']}",
            preheader=campaign.get("preheader") or "",
            content=campaign.get("content") or {},
            unsubscribe_url=f"{site_url()}/newsletter/unsubscribe?token=preview",
            first_name=None,
            **brand_kwargs(),
        )
        send_resend_email(to_email=target, subject=f"[Δοκιμή] {campaign['subject']}", html=html, text=text)
        return {"ok": True, "message": "Η δοκιμαστική αποστολή ολοκληρώθηκε."}

    @app.post("/api/newsletter/admin/campaigns/{campaign_id}/schedule")
    def schedule_campaign(campaign_id: str, payload: CampaignPayload, authorization: Optional[str] = Header(default=None)):
        require_admin(authorization)
        campaign_id = campaign_uuid(campaign_id)
        if not payload.scheduled_at:
            raise HTTPException(status_code=400, detail="Χρειάζεται ημερομηνία αποστολής.")
        when = parse_schedule_time(payload.scheduled_at)
        updated = sb_patch(
            "newsletter_campaigns",
            f"?id=eq.{campaign_id}&status=in.(draft,scheduled)",
            {
                "subject": payload.subject.strip(),
                "preheader": payload.preheader.strip(),
                "content": payload.content,
                "status": "scheduled",
                "scheduled_at": _iso(when),
            },
        )
        if not updated:
            raise HTTPException(status_code=400, detail="Μπορείς να προγραμματίσεις μόνο πρόχειρη καμπάνια.")
        return {"ok": True, "scheduled_at": _iso(when)}

    @app.post("/api/newsletter/admin/campaigns/{campaign_id}/unschedule")
    def unschedule_campaign(campaign_id: str, authorization: Optional[str] = Header(default=None)):
        require_admin(authorization)
        campaign_id = campaign_uuid(campaign_id)
        updated = sb_patch(
            "newsletter_campaigns",
            f"?id=eq.{campaign_id}&status=eq.scheduled",
            {"status": "draft", "scheduled_at": None},
        )
        if not updated:
            raise HTTPException(status_code=400, detail="Η καμπάνια δεν είναι προγραμματισμένη.")
        return {"ok": True}

    @app.post("/api/newsletter/admin/campaigns/{campaign_id}/send")
    def send_campaign(campaign_id: str, payload: SendRequest, authorization: Optional[str] = Header(default=None)):
        require_admin(authorization)
        campaign_id = campaign_uuid(campaign_id)
        if not payload.confirm:
            raise HTTPException(status_code=400, detail="Χρειάζεται ρητή επιβεβαίωση πριν την αποστολή.")
        active = sb_select("newsletter_subscribers", "?status=eq.active&select=id,email")
        allowed = [row for row in active if recipient_allowed(row["email"])]
        if payload.expected_recipients != len(allowed):
            raise HTTPException(status_code=400, detail="Ο αριθμός παραληπτών άλλαξε. Έλεγξέ τον ξανά.")
        rows = sb_select("newsletter_campaigns", f"?id=eq.{campaign_id}&select=*")
        if not rows:
            raise HTTPException(status_code=404, detail="Η καμπάνια δεν βρέθηκε.")
        if rows[0]["status"] in {"sending", "sent"}:
            raise HTTPException(status_code=400, detail="Η καμπάνια έχει ήδη αποσταλεί ή αποστέλλεται.")
        thread = threading.Thread(target=queue_and_send, args=(campaign_id,), daemon=True)
        thread.start()
        return {"ok": True, "recipient_count": len(allowed), "message": "Η αποστολή ξεκίνησε."}

    @app.post("/api/newsletter/cron")
    def cron_send(request: Request, x_newsletter_cron: Optional[str] = Header(default=None)):
        secret = env("NEWSLETTER_CRON_SECRET")
        if not secret or x_newsletter_cron != secret:
            raise HTTPException(status_code=401, detail="Unauthorized")
        due = sb_select(
            "newsletter_campaigns",
            f"?status=eq.scheduled&scheduled_at=lte.{urllib.parse.quote(_iso(_now()))}&select=id",
        )
        for row in due:
            threading.Thread(target=queue_and_send, args=(row["id"],), daemon=True).start()
        return {"ok": True, "started": len(due)}

    @app.post("/api/newsletter/webhooks/resend")
    async def resend_webhook(request: Request):
        secret = env("RESEND_WEBHOOK_SECRET")
        payload = await request.body()
        if not secret or not verify_resend_signature(secret, request.headers, payload):
            raise HTTPException(status_code=401, detail="Invalid signature")
        event = json.loads(payload.decode("utf-8"))
        event_type = str(event.get("type") or "")
        data = event.get("data") or {}
        message_id = str(data.get("email_id") or data.get("id") or "")
        to_list = data.get("to") or []
        email = normalize_email(to_list[0]) if isinstance(to_list, list) and to_list else ""
        if event_type == "email.delivered" and message_id:
            sb_patch("newsletter_deliveries", f"?provider_message_id=eq.{urllib.parse.quote(message_id)}", {"status": "delivered"})
        if event_type in {"email.bounced", "email.complained"} and email:
            status = "bounced" if event_type == "email.bounced" else "complained"
            sb_patch("newsletter_subscribers", f"?email=eq.{urllib.parse.quote(email)}", {"status": status})
            if message_id:
                sb_patch(
                    "newsletter_deliveries",
                    f"?provider_message_id=eq.{urllib.parse.quote(message_id)}",
                    {"status": status},
                )
        return {"ok": True}


def verify_resend_signature(secret: str, headers: Any, payload: bytes) -> bool:
    msg_id = headers.get("svix-id") or headers.get("webhook-id")
    timestamp = headers.get("svix-timestamp") or headers.get("webhook-timestamp")
    signature = headers.get("svix-signature") or headers.get("webhook-signature")
    if not msg_id or not timestamp or not signature:
        return False
    try:
        ts = int(timestamp)
    except ValueError:
        return False
    if abs(time.time() - ts) > 300:
        return False
    raw_secret = secret.split("_", 1)[1] if secret.startswith("whsec_") else secret
    try:
        key = base64.b64decode(raw_secret)
    except Exception:
        key = secret.encode("utf-8")
    signed = f"{msg_id}.{timestamp}.".encode("utf-8") + payload
    digest = hmac.new(key, signed, hashlib.sha256).digest()
    expected = base64.b64encode(digest).decode("ascii")
    for part in signature.split():
        value = part.split(",", 1)[-1]
        if hmac.compare_digest(value, expected):
            return True
    return False
