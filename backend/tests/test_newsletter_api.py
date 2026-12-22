import os
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

import newsletter


def _app() -> TestClient:
    app = FastAPI()
    newsletter.register_newsletter_routes(app, lambda *args, **kwargs: None)
    return TestClient(app)


class NewsletterApiTest(unittest.TestCase):
    def setUp(self):
        self.client = _app()
        self.env = patch.dict(
            os.environ,
            {
                "SUPABASE_URL": "https://example.supabase.co",
                "SUPABASE_ANON_KEY": "anon",
                "SUPABASE_SERVICE_ROLE_KEY": "service",
                "NEWSLETTER_RESTRICT_RECIPIENTS": "true",
                "NEWSLETTER_TEST_EMAIL": "allowed@example.test",
                "NEWSLETTER_ADMIN_EMAILS": "admin@example.test",
                "PUBLIC_SITE_URL": "https://www.technotes.gr",
            },
            clear=False,
        )
        self.env.start()

    def tearDown(self):
        self.env.stop()

    def test_duplicate_signup_returns_the_same_message(self):
        existing = {"id": "sub-1", "email": "kid@example.com", "status": "active", "first_name": None}
        with patch.object(newsletter, "find_subscriber", return_value=existing), patch.object(
            newsletter, "send_confirmation"
        ) as send:
            first = self.client.post(
                "/api/newsletter/subscribe",
                json={"email": "kid@example.com", "consent": True, "website": ""},
            )
            second = self.client.post(
                "/api/newsletter/subscribe",
                json={"email": "KID@example.com", "consent": True, "website": ""},
            )
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.json()["message"], second.json()["message"])
        self.assertEqual(first.json()["message"], newsletter.GENERIC_SIGNUP_MESSAGE)
        send.assert_not_called()

    def test_honeypot_does_not_store_or_send(self):
        with patch.object(newsletter, "find_subscriber") as find, patch.object(newsletter, "sb_insert") as insert:
            response = self.client.post(
                "/api/newsletter/subscribe",
                json={"email": "bot@example.com", "consent": True, "website": "http://spam.test"},
            )
        self.assertEqual(response.status_code, 200)
        find.assert_not_called()
        insert.assert_not_called()

    def test_confirm_activates_pending_subscriber(self):
        token_row = {
            "id": "tok-1",
            "subscriber_id": "sub-1",
            "used_at": None,
            "expires_at": (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat(),
        }
        subscriber = {"id": "sub-1", "email": "allowed@example.test", "status": "pending", "first_name": "Νίκος"}
        with patch.object(newsletter, "lookup_token", return_value=token_row), patch.object(
            newsletter, "sb_select", return_value=[subscriber]
        ), patch.object(newsletter, "sb_patch", return_value=[]), patch.object(
            newsletter, "unsubscribe_links", return_value=("https://www.technotes.gr/u", "https://www.technotes.gr/api/u")
        ), patch.object(newsletter, "send_resend_email", return_value="msg_1"):
            response = self.client.post("/api/newsletter/confirm", json={"token": "a" * 24})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["ok"])

    def test_expired_token_is_rejected(self):
        token_row = {
            "id": "tok-1",
            "subscriber_id": "sub-1",
            "used_at": None,
            "expires_at": (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat(),
        }
        with patch.object(newsletter, "lookup_token", return_value=token_row):
            response = self.client.post("/api/newsletter/confirm", json={"token": "a" * 24})
        self.assertEqual(response.status_code, 400)
        self.assertIn("λήξει", response.json()["detail"])

    def test_unsubscribe_marks_subscriber(self):
        token_row = {
            "id": "tok-2",
            "subscriber_id": "sub-1",
            "expires_at": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
        }
        with patch.object(newsletter, "lookup_token", return_value=token_row), patch.object(
            newsletter, "sb_patch", return_value=[]
        ) as patch_row:
            response = self.client.post("/api/newsletter/unsubscribe", json={"token": "b" * 24})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(patch_row.call_args_list[0].args[2]["status"], "unsubscribed")

    def test_admin_routes_reject_missing_auth(self):
        response = self.client.get("/api/newsletter/admin/campaigns")
        self.assertEqual(response.status_code, 401)

    def test_admin_routes_reject_non_admin_user(self):
        with patch.object(newsletter, "get_user_from_access_token", return_value={"email": "other@example.test"}):
            response = self.client.get(
                "/api/newsletter/admin/campaigns",
                headers={"Authorization": "Bearer user-token"},
            )
        self.assertEqual(response.status_code, 403)

    def test_duplicate_delivery_is_not_sent_again(self):
        campaign = {"id": "camp-1", "subject": "Θέμα", "preheader": "", "content": {}, "status": "draft"}
        subscriber = {"id": "sub-1", "email": "allowed@example.test", "first_name": None}

        def fake_select(table, query):
            if table == "newsletter_campaigns":
                return [campaign]
            if table == "newsletter_subscribers":
                return [subscriber]
            if table == "newsletter_deliveries":
                return [{"status": "sent"}]
            return []

        with patch.object(newsletter, "sb_select", side_effect=fake_select), patch.object(
            newsletter, "sb_insert"
        ) as insert, patch.object(newsletter, "sb_patch", return_value=[]), patch.object(
            newsletter, "send_resend_email"
        ) as send, patch.object(newsletter.time, "sleep", return_value=None):
            newsletter.queue_and_send("camp-1")
        insert.assert_not_called()
        send.assert_not_called()

    def test_webhook_rejects_bad_signature(self):
        response = self.client.post("/api/newsletter/webhooks/resend", content=b"{}")
        self.assertEqual(response.status_code, 401)

    def test_webhook_bounce_updates_subscriber(self):
        payload = b'{"type":"email.bounced","data":{"email_id":"msg_9","to":["kid@example.com"]}}'
        with patch.object(newsletter, "verify_resend_signature", return_value=True), patch.object(
            newsletter, "sb_patch", return_value=[]
        ) as patch_row:
            os.environ["RESEND_WEBHOOK_SECRET"] = "whsec_test"
            response = self.client.post("/api/newsletter/webhooks/resend", content=payload)
        self.assertEqual(response.status_code, 200)
        statuses = [call.args[2].get("status") for call in patch_row.call_args_list]
        self.assertIn("bounced", statuses)


if __name__ == "__main__":
    unittest.main()
