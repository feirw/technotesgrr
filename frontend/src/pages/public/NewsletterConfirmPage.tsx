import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '@/components/auth/Button';
import FormAlert from '@/components/auth/FormAlert';
import { apiFetch } from '@/utils/apiClient';
import { getBackendUrl } from '@/utils/backendUrl';

const NewsletterConfirmPage: React.FC = () => {
  const [params] = useSearchParams();
  const token = useMemo(() => params.get('token') || '', [params]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const onConfirm = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await apiFetch<{ message?: string }>(
        `${getBackendUrl()}/api/newsletter/confirm`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        }
      );
      setSuccess(result.message || 'Η εγγραφή επιβεβαιώθηκε.');
    } catch {
      setError('Ο σύνδεσμος δεν ισχύει, έχει λήξει ή έχει ήδη χρησιμοποιηθεί.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto max-w-xl px-4 py-10">
      <h1 className="text-3xl font-black text-gray-900 dark:text-[#faf5ef]">
        Επιβεβαίωση newsletter
      </h1>
      <p className="mt-3 text-base leading-relaxed text-gray-700 dark:text-gray-200">
        Πάτα το κουμπί για να ολοκληρωθεί η εγγραφή. Το άνοιγμα του συνδέσμου από μόνο του δεν σε
        γράφει στη λίστα.
      </p>
      <div className="mt-6 space-y-4">
        <FormAlert tone="error" message={error} />
        <FormAlert tone="success" message={success} />
        {!token && <FormAlert tone="error" message="Λείπει ο σύνδεσμος επιβεβαίωσης." />}
        {token && !success && (
          <Button
            type="button"
            loading={loading}
            onClick={() => void onConfirm()}
            className="sm:w-auto"
          >
            Επιβεβαιώνω την εγγραφή
          </Button>
        )}
      </div>
    </div>
  );
};

export default NewsletterConfirmPage;
