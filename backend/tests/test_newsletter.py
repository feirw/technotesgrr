import base64
import hashlib
import hmac
import json
import os
import time
import unittest
from unittest.mock import patch

import newsletter
from newsletter_templates import SAMPLE_CAMPAIGN, campaign_email, confirmation_email, welcome_email


class NewsletterHelpersTest(unittest.TestCase):
    def test_normalize_email(self):
        self.assertEqual(newsletter.normalize_email("  Ada@Example.COM "), "ada@example.com")

    def test_hash_token_is_not_plaintext(self):
        token = "plain-token-value"
        digest = newsletter.hash_token(token)
        self.assertNotEqual(digest, token)
        self.assertEqual(len(digest), 64)

    def test_restricts_unknown_recipients_by_default(self):
        with patch.dict(os.environ, {"NEWSLETTER_RESTRICT_RECIPIENTS": "true", "NEWSLETTER_TEST_EMAIL": "allowed@example.test"}, clear=False):
            self.assertTrue(newsletter.recipient_allowed("allowed@example.test"))
            self.assertTrue(newsletter.recipient_allowed("delivered@resend.dev"))
            self.assertFalse(newsletter.recipient_allowed("student@example.com"))

    def test_generic_signup_message_does_not_reveal_existing_address(self):
        self.assertIn("Αν το email μπορεί να εγγραφεί", newsletter.GENERIC_SIGNUP_MESSAGE)

    def test_confirmation_email_requires_a_button_page(self):
        subject, html, text = confirmation_email(
            confirm_url="https://www.technotes.gr/newsletter/confirm?token=abc",
            first_name="Μαρία",
            site_url="https://www.technotes.gr",
            logo_url="https://www.technotes.gr/images/brand/logo.png",
            company_name="",
            company_address="",
        )
        self.assertIn("Επιβεβαίωσε", subject)
        self.assertIn("newsletter/confirm?token=abc", html)
        self.assertIn("[PLACEHOLDER]", html)
        self.assertIn("Μαρία", text)

    def test_campaign_template_has_unsubscribe_and_no_invented_stats(self):
        html, text = campaign_email(
            subject=SAMPLE_CAMPAIGN["subject"],
            preheader=SAMPLE_CAMPAIGN["preheader"],
            content=SAMPLE_CAMPAIGN["content"],
            unsubscribe_url="https://www.technotes.gr/newsletter/unsubscribe?token=xyz",
            first_name=None,
            site_url="https://www.technotes.gr",
            logo_url="https://www.technotes.gr/images/brand/logo.png",
            company_name="",
            company_address="",
        )
        self.assertIn("Διαγραφή από το newsletter", html)
        self.assertIn("[PLACEHOLDER]", html)
        self.assertNotIn("βαθμ", html.lower())
        self.assertIn("Διαγραφή:", text)

    def test_welcome_email_has_unsubscribe(self):
        _subject, html, text = welcome_email(
            first_name=None,
            unsubscribe_url="https://www.technotes.gr/newsletter/unsubscribe?token=xyz",
            site_url="https://www.technotes.gr",
            logo_url="https://www.technotes.gr/images/brand/logo.png",
            company_name="Technotes",
            company_address="Athens",
        )
        self.assertIn("unsubscribe?token=xyz", html)
        self.assertIn("unsubscribe?token=xyz", text)

    def test_webhook_signature(self):
        secret_raw = base64.b64encode(b"test-secret-key-32-bytes-long!!").decode("ascii")
        secret = f"whsec_{secret_raw}"
        payload = json.dumps({"type": "email.bounced"}).encode("utf-8")
        msg_id = "msg_123"
        timestamp = str(int(time.time()))
        signed = f"{msg_id}.{timestamp}.".encode("utf-8") + payload
        digest = hmac.new(base64.b64decode(secret_raw), signed, hashlib.sha256).digest()
        signature = "v1," + base64.b64encode(digest).decode("ascii")
        headers = {"svix-id": msg_id, "svix-timestamp": timestamp, "svix-signature": signature}
        self.assertTrue(newsletter.verify_resend_signature(secret, headers, payload))
        self.assertFalse(newsletter.verify_resend_signature(secret, headers, b"{}"))

    def test_expired_webhook_timestamp_is_rejected(self):
        secret_raw = base64.b64encode(b"test-secret-key-32-bytes-long!!").decode("ascii")
        secret = f"whsec_{secret_raw}"
        payload = b"{}"
        headers = {
            "svix-id": "msg_123",
            "svix-timestamp": str(int(time.time()) - 1000),
            "svix-signature": "v1,aaaa",
        }
        self.assertFalse(newsletter.verify_resend_signature(secret, headers, payload))


if __name__ == "__main__":
    unittest.main()
