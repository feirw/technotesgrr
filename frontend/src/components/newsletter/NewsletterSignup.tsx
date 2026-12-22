import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '@/components/auth/Button';
import FormAlert from '@/components/auth/FormAlert';
import { apiFetch } from '@/utils/apiClient';
import { getBackendUrl } from '@/utils/backendUrl';

const CONSENT_TEXT =
  'Θέλω να λαμβάνω το μηνιαίο newsletter του Technotes με νέα, συμβουλές και υλικό προετοιμασίας για τις Πανελλήνιες Πληροφορικής. Μπορώ να διαγραφώ όποτε θέλω.';

const NewsletterSignup: React.FC = () => {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!email.trim()) {
      setError('Γράψε το email σου.');
      return;
    }
    if (!consent) {
      setError('Για την εγγραφή χρειάζεται να συμφωνήσεις με τη λήψη του newsletter.');
      return;
    }
    setLoading(true);
    try {
      const result = await apiFetch<{ message?: string }>(
        `${getBackendUrl()}/api/newsletter/subscribe`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            first_name: firstName.trim() || null,
            consent: true,
            source: 'home',
            website,
          }),
        }
      );
      setSuccess(
        result.message ||
          'Αν το email μπορεί να εγγραφεί, θα λάβεις μήνυμα επιβεβαίωσης. Έλεγξε και τα ανεπιθύμητα.'
      );
      setEmail('');
      setFirstName('');
      setConsent(false);
    } catch {
      setError('Η εγγραφή δεν ολοκληρώθηκε. Δοκίμασε ξανά σε λίγο.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="newsletter-heading"
      className="mx-auto mt-12 max-w-3xl rounded-2xl border border-gray-200/50 bg-white/80 p-6 shadow-lg dark:border-white/15 dark:bg-[#3a2658]/90"
    >
      <h2 id="newsletter-heading" className="text-2xl font-black text-gray-900 dark:text-[#faf5ef]">
        Μηνιαίο newsletter
      </h2>
      <p className="mt-2 text-base leading-relaxed text-gray-700 dark:text-gray-200">
        Νέα, συμβουλές και υλικό προετοιμασίας για τις Πανελλήνιες Πληροφορικής. Μία φορά τον μήνα.
      </p>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
        Η εγγραφή είναι για άτομα 15 ετών και άνω. Αν είσαι μικρότερος ή μικρότερη, εγγράφεται ο
        γονέας.
      </p>
      <form className="mt-5 space-y-4" onSubmit={onSubmit} noValidate>
        <FormAlert tone="error" message={error} />
        <FormAlert tone="success" message={success} />
        <div className="hidden" aria-hidden="true">
          <label htmlFor="newsletter-website">Website</label>
          <input
            id="newsletter-website"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>
        <div>
          <label
            htmlFor="newsletter-email"
            className="mb-1 block text-sm font-bold text-gray-900 dark:text-[#faf5ef]"
          >
            Email
          </label>
          <input
            id="newsletter-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-12 w-full rounded-2xl border border-gray-300 bg-white px-4 text-base text-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-[#f07f97] dark:border-white/20 dark:bg-[#2d1c48] dark:text-[#faf5ef]"
          />
        </div>
        <div>
          <label
            htmlFor="newsletter-name"
            className="mb-1 block text-sm font-bold text-gray-900 dark:text-[#faf5ef]"
          >
            Μικρό όνομα <span className="font-medium text-gray-500">(προαιρετικό)</span>
          </label>
          <input
            id="newsletter-name"
            name="first_name"
            type="text"
            autoComplete="given-name"
            maxLength={80}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="min-h-12 w-full rounded-2xl border border-gray-300 bg-white px-4 text-base text-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-[#f07f97] dark:border-white/20 dark:bg-[#2d1c48] dark:text-[#faf5ef]"
          />
        </div>
        <label className="flex items-start gap-3 text-sm leading-relaxed text-gray-800 dark:text-gray-100">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 h-5 w-5 rounded border-gray-400 text-[#e06d88] focus-visible:ring-2 focus-visible:ring-[#f07f97]"
          />
          <span>
            {CONSENT_TEXT}{' '}
            <Link
              to="/privacy-policy"
              className="font-bold text-[#8a3d55] underline dark:text-coral-light"
            >
              Πολιτική Απορρήτου
            </Link>
          </span>
        </label>
        <Button type="submit" loading={loading} className="sm:w-auto">
          Εγγραφή
        </Button>
      </form>
    </section>
  );
};

export default NewsletterSignup;
