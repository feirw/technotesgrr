import os
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

import newsletter

CAMPAIGN_ID = "5f0c2a8e-3b1d-4c7a-9e2f-1a2b3c4d5e6f"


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
        ) as insert, patch.object(newsletter, "sb_patch", return_value=[campaign]), patch.object(
            newsletter, "send_resend_email"
        ) as send, patch.object(newsletter.time, "sleep", return_value=None):
            newsletter.queue_and_send("camp-1")
        insert.assert_not_called()
        send.assert_not_called()

    def test_campaign_already_claimed_is_not_sent(self):
        # Το PATCH με φίλτρο status δεν επιστρέφει γραμμή: άλλος worker την έχει ήδη πάρει.
        with patch.object(newsletter, "sb_patch", return_value=[]) as patch_row, patch.object(
            newsletter, "sb_select"
        ) as select, patch.object(newsletter, "send_resend_email") as send:
            newsletter.queue_and_send(CAMPAIGN_ID)
        self.assertIn("status=in.(draft,scheduled)", patch_row.call_args_list[0].args[1])
        select.assert_not_called()
        send.assert_not_called()

    def test_failed_send_returns_campaign_to_draft(self):
        campaign = {"id": CAMPAIGN_ID, "subject": "Θέμα", "preheader": "", "content": {}, "status": "sending"}
        with patch.object(newsletter, "sb_patch", return_value=[campaign]) as patch_row, patch.object(
            newsletter, "sb_select", side_effect=RuntimeError("db down")
        ):
            newsletter.queue_and_send(CAMPAIGN_ID)
        self.assertEqual(patch_row.call_args_list[-1].args[2], {"status": "draft"})

    def _as_admin(self):
        return patch.object(newsletter, "get_user_from_access_token", return_value={"email": "admin@example.test"})

    def test_campaign_id_must_be_uuid(self):
        with self._as_admin(), patch.object(newsletter, "sb_select") as select:
            response = self.client.post(
                "/api/newsletter/admin/campaigns/x%26status=eq.sent/preview",
                headers={"Authorization": "Bearer admin-token"},
            )
        self.assertEqual(response.status_code, 404)
        select.assert_not_called()

    def test_schedule_rejects_past_date(self):
        past = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
        with self._as_admin(), patch.object(newsletter, "sb_patch") as patch_row:
            response = self.client.post(
                f"/api/newsletter/admin/campaigns/{CAMPAIGN_ID}/schedule",
                headers={"Authorization": "Bearer admin-token"},
                json={"subject": "Θέμα", "scheduled_at": past},
            )
        self.assertEqual(response.status_code, 400)
        patch_row.assert_not_called()

    def test_schedule_only_touches_draft_or_scheduled(self):
        future = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
        with self._as_admin(), patch.object(newsletter, "sb_patch", return_value=[{"id": CAMPAIGN_ID}]) as patch_row:
            response = self.client.post(
                f"/api/newsletter/admin/campaigns/{CAMPAIGN_ID}/schedule",
                headers={"Authorization": "Bearer admin-token"},
                json={"subject": "Θέμα", "scheduled_at": future},
            )
        self.assertEqual(response.status_code, 200)
        self.assertIn("status=in.(draft,scheduled)", patch_row.call_args.args[1])
        self.assertEqual(patch_row.call_args.args[2]["status"], "scheduled")

    def test_unschedule_returns_to_draft(self):
        with self._as_admin(), patch.object(newsletter, "sb_patch", return_value=[{"id": CAMPAIGN_ID}]) as patch_row:
            response = self.client.post(
                f"/api/newsletter/admin/campaigns/{CAMPAIGN_ID}/unschedule",
                headers={"Authorization": "Bearer admin-token"},
            )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(patch_row.call_args.args[2]["status"], "draft")

    def test_unsubscribe_link_opened_in_browser_redirects_without_unsubscribing(self):
        with patch.object(newsletter, "sb_patch") as patch_row:
            response = self.client.get(
                "/api/newsletter/unsubscribe?token=" + "c" * 24, follow_redirects=False
            )
        self.assertEqual(response.status_code, 303)
        self.assertEqual(
            response.headers["location"],
            "https://www.technotes.gr/newsletter/unsubscribe?token=" + "c" * 24,
        )
        patch_row.assert_not_called()

    def test_cron_requires_secret(self):
        os.environ["NEWSLETTER_CRON_SECRET"] = "cron-secret"
        try:
            response = self.client.post("/api/newsletter/cron", headers={"X-Newsletter-Cron": "wrong"})
        finally:
            del os.environ["NEWSLETTER_CRON_SECRET"]
        self.assertEqual(response.status_code, 401)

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
