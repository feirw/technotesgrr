import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '@/components/auth/Button';
import FormAlert from '@/components/auth/FormAlert';
import { apiFetch } from '@/utils/apiClient';
import { getBackendUrl } from '@/utils/backendUrl';

const NewsletterUnsubscribePage: React.FC = () => {
  const [params] = useSearchParams();
  const token = useMemo(() => params.get('token') || '', [params]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const onUnsubscribe = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await apiFetch<{ message?: string }>(
        `${getBackendUrl()}/api/newsletter/unsubscribe`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        }
      );
      setSuccess(result.message || 'Διαγράφηκες από το newsletter.');
    } catch {
      setError('Ο σύνδεσμος διαγραφής δεν ισχύει ή έχει λήξει.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto max-w-xl px-4 py-10">
      <h1 className="text-3xl font-black text-gray-900 dark:text-[#faf5ef]">
        Διαγραφή από το newsletter
      </h1>
      <p className="mt-3 text-base leading-relaxed text-gray-700 dark:text-gray-200">
        Δεν χρειάζεται σύνδεση. Πάτα το κουμπί για να σταματήσεις τα email.
      </p>
      <div className="mt-6 space-y-4">
        <FormAlert tone="error" message={error} />
        <FormAlert tone="success" message={success} />
        {!token && <FormAlert tone="error" message="Λείπει ο σύνδεσμος διαγραφής." />}
        {token && !success && (
          <Button
            type="button"
            loading={loading}
            onClick={() => void onUnsubscribe()}
            className="sm:w-auto"
          >
            Διαγραφή
          </Button>
        )}
      </div>
    </div>
  );
};

export default NewsletterUnsubscribePage;
