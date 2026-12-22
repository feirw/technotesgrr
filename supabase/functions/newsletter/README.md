# Newsletter (Supabase Edge Function)

Μία function, `newsletter`, που κάνει όλη τη δουλειά του newsletter. Δεν χρειάζεται Render.

| Διαδρομή | Τι κάνει |
| --- | --- |
| `POST /subscribe` | Εγγραφή (double opt-in, honeypot, όριο επανάληψης ανά email) |
| `POST /confirm` | Επιβεβαίωση από τον σύνδεσμο του email |
| `GET/POST /unsubscribe` | Διαγραφή (one-click για Gmail/Apple Mail) |
| `/admin/*` | Καμπάνιες, προεπισκόπηση, δοκιμή, προγραμματισμός, αποστολή (μόνο για `NEWSLETTER_ADMIN_EMAILS`) |
| `POST /cron` | Καλείται κάθε λεπτό από το `pg_cron` και στέλνει έως 200 email ανά κλήση |
| `POST /webhooks/resend` | delivered / bounced / complained από το Resend |

## Ρύθμιση

1. **Migrations** (SQL Editor ή `supabase db push`):
   `20261222140000_newsletter.sql` και μετά `20261222190000_newsletter_edge_queue.sql`.
2. **Deploy:**
   ```bash
   supabase functions deploy newsletter --no-verify-jwt
   ```
   Το `--no-verify-jwt` χρειάζεται γιατί η εγγραφή και τα webhooks έρχονται χωρίς σύνδεση.
   Η διαχείριση ελέγχει μόνη της το token του χρήστη.
3. **Secrets** (Dashboard > Edge Functions > Secrets, ή `supabase secrets set`):
   - `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`
   - `NEWSLETTER_FROM` (π.χ. `Technotes <newsletter@technotes.gr>`)
   - `NEWSLETTER_ADMIN_EMAILS` (κόμμα ανάμεσα)
   - `NEWSLETTER_TEST_EMAIL`
   - `NEWSLETTER_RESTRICT_RECIPIENTS` (`true` μέχρι να τελειώσουν οι δοκιμές)
   - `NEWSLETTER_TOKEN_SECRET`, `NEWSLETTER_CRON_SECRET` (μεγάλα τυχαία κείμενα)
   - `NEWSLETTER_COMPANY_NAME`, `NEWSLETTER_COMPANY_ADDRESS` (υποσέλιδο των email)
   - προαιρετικά `PUBLIC_SITE_URL`, `NEWSLETTER_ALLOWED_ORIGINS`

   Τα `SUPABASE_URL` και `SUPABASE_SERVICE_ROLE_KEY` τα δίνει μόνο του το Supabase.
4. **Cron:** βάλε στο Vault τα δύο secrets που διαβάζει το job `newsletter-send`:
   ```sql
   select vault.create_secret('https://<project-ref>.supabase.co', 'newsletter_project_url');
   select vault.create_secret('<ίδιο με NEWSLETTER_CRON_SECRET>', 'newsletter_cron_secret');
   ```
5. **Resend webhook:** `https://<project-ref>.supabase.co/functions/v1/newsletter/webhooks/resend`
   με τα events `email.delivered`, `email.bounced`, `email.complained`.

## Tests

```bash
cd supabase/functions/newsletter
deno test --allow-net=jsr.io
```
