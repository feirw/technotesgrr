import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import Button from '@/components/auth/Button';
import FormAlert from '@/components/auth/FormAlert';
import { useAuth } from '@/context/AuthContext';
import { newsletterApiUrl, supabase } from '@/lib/supabase';
import { apiFetch } from '@/utils/apiClient';

type Campaign = {
  id: string;
  subject: string;
  preheader: string;
  content: CampaignContent;
  status: string;
  scheduled_at: string | null;
  sent_at: string | null;
};

type CampaignContent = {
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

type Meta = {
  recipient_count: number;
  sample: { subject: string; preheader: string; content: CampaignContent };
  subject_suggestions: Array<{ subject: string; preheader: string }>;
  restrict_recipients: boolean;
};

async function adminFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('not_signed_in');
  return apiFetch<T>(newsletterApiUrl(path), {
    // Χωρίς αυτόματες επαναλήψεις: μια αποστολή που απέτυχε δεν πρέπει να ξαναγίνει χωρίς να το ζητήσεις.
    retries: 0,
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Πρόχειρη',
  scheduled: 'Προγραμματισμένη',
  sending: 'Αποστέλλεται',
  sent: 'Στάλθηκε',
  cancelled: 'Ακυρώθηκε',
};

const formatDateTime = (value: string | null) =>
  value ? new Date(value).toLocaleString('el-GR', { dateStyle: 'medium', timeStyle: 'short' }) : '';

const emptyContent = (): CampaignContent => ({
  headline: '',
  intro: '',
  story: { title: '', body: '', image_url: '', image_alt: '', button_label: '', button_url: '' },
  items: [
    { title: '', body: '', url: '' },
    { title: '', body: '', url: '' },
    { title: '', body: '', url: '' },
  ],
  closing: '',
});

const NewsletterAdminPage: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [meta, setMeta] = useState<Meta | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [stats, setStats] = useState<
    Record<
      string,
      { sent: number; delivered: number; bounced: number; queued?: number; failed?: number }
    >
  >({});
  const [unsubscribed, setUnsubscribed] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [preheader, setPreheader] = useState('');
  const [content, setContent] = useState<CampaignContent>(emptyContent());
  const [preview, setPreview] = useState<string | null>(null);
  const [scheduleAt, setScheduleAt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [forbidden, setForbidden] = useState(false);

  const selected = useMemo(
    () => campaigns.find((c) => c.id === selectedId) || null,
    [campaigns, selectedId]
  );

  const load = useCallback(async () => {
    setError(null);
    try {
      const nextMeta = await adminFetch<Meta>('/admin/meta');
      const list = await adminFetch<{
        campaigns: Campaign[];
        stats: Record<
          string,
          { sent: number; delivered: number; bounced: number; queued?: number; failed?: number }
        >;
        unsubscribed: number;
      }>('/admin/campaigns');
      setMeta(nextMeta);
      setCampaigns(list.campaigns);
      setStats(list.stats);
      setUnsubscribed(list.unsubscribed);
      setForbidden(false);
    } catch {
      setForbidden(true);
    }
  }, []);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const fillSample = () => {
    if (!meta) return;
    setSubject(meta.sample.subject);
    setPreheader(meta.sample.preheader);
    setContent({ ...emptyContent(), ...meta.sample.content });
  };

  const save = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const payload = { subject, preheader, content };
      if (selectedId) {
        await adminFetch(`/admin/campaigns/${selectedId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        const created = await adminFetch<Campaign>('/admin/campaigns', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSelectedId(created.id);
      }
      setNotice('Η καμπάνια αποθηκεύτηκε.');
      await load();
    } catch {
      setError('Η αποθήκευση απέτυχε.');
    } finally {
      setLoading(false);
    }
  };

  const openCampaign = (campaign: Campaign) => {
    setSelectedId(campaign.id);
    setSubject(campaign.subject);
    setPreheader(campaign.preheader);
    setContent({ ...emptyContent(), ...campaign.content });
    setPreview(null);
  };

  if (isLoading) return <p className="container mx-auto px-4 py-10">Περίμενε…</p>;
  if (!user) return <Navigate to="/login?redirect=%2Fnewsletter-admin" replace />;
  if (forbidden) {
    return (
      <div className="container mx-auto max-w-xl px-4 py-10">
        <h1 className="text-3xl font-black">Newsletter</h1>
        <p className="mt-3">Δεν έχεις πρόσβαση σε αυτή τη σελίδα.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-black text-gray-900 dark:text-[#faf5ef]">Newsletter</h1>
      <p className="mt-2 text-gray-700 dark:text-gray-200">
        Ενεργοί παραλήπτες για αποστολή: <strong>{meta?.recipient_count ?? '—'}</strong>
        {meta?.restrict_recipients
          ? ' · οι αποστολές είναι περιορισμένες στη διεύθυνση δοκιμής.'
          : ''}
      </p>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
        Διαγραφές συνολικά: {unsubscribed}
      </p>
      <div className="mt-4 space-y-3">
        <FormAlert tone="error" message={error} />
        <FormAlert tone="success" message={notice} />
      </div>

      {meta?.subject_suggestions && (
        <div className="mt-6 rounded-2xl border border-gray-200 p-4 dark:border-white/15">
          <h2 className="font-bold">Προτάσεις θέματος</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {meta.subject_suggestions.map((item) => (
              <li key={item.subject}>
                <button
                  type="button"
                  className="text-left underline"
                  onClick={() => {
                    setSubject(item.subject);
                    setPreheader(item.preheader);
                  }}
                >
                  {item.subject}
                </button>
                <span className="text-gray-600 dark:text-gray-300"> — {item.preheader}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setSelectedId(null);
              setSubject('');
              setPreheader('');
              setContent(emptyContent());
            }}
          >
            Νέα καμπάνια
          </Button>
          <ul className="mt-3 space-y-2">
            {campaigns.map((campaign) => (
              <li key={campaign.id}>
                <button
                  type="button"
                  className="w-full rounded-xl border px-3 py-2 text-left text-sm"
                  onClick={() => openCampaign(campaign)}
                >
                  {campaign.subject}
                  <span className="block text-xs text-gray-500">
                    {STATUS_LABELS[campaign.status] ?? campaign.status}
                    {campaign.status === 'scheduled' && campaign.scheduled_at
                      ? ` · ${formatDateTime(campaign.scheduled_at)}`
                      : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <section className="space-y-3">
          <Button type="button" variant="secondary" onClick={fillSample} className="sm:w-auto">
            Συμπλήρωση placeholder περιεχομένου
          </Button>
          <label className="block text-sm font-bold">
            Θέμα
            <input
              className="mt-1 min-h-12 w-full rounded-2xl border px-3"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </label>
          <label className="block text-sm font-bold">
            Preheader
            <input
              className="mt-1 min-h-12 w-full rounded-2xl border px-3"
              value={preheader}
              onChange={(e) => setPreheader(e.target.value)}
            />
          </label>
          <label className="block text-sm font-bold">
            Επικεφαλίδα
            <input
              className="mt-1 min-h-12 w-full rounded-2xl border px-3"
              value={content.headline || ''}
              onChange={(e) => setContent({ ...content, headline: e.target.value })}
            />
          </label>
          <label className="block text-sm font-bold">
            Εισαγωγή
            <textarea
              className="mt-1 min-h-24 w-full rounded-2xl border px-3 py-2"
              value={content.intro || ''}
              onChange={(e) => setContent({ ...content, intro: e.target.value })}
            />
          </label>
          <label className="block text-sm font-bold">
            Κύριο θέμα
            <input
              className="mt-1 min-h-12 w-full rounded-2xl border px-3"
              value={content.story?.title || ''}
              onChange={(e) =>
                setContent({ ...content, story: { ...content.story, title: e.target.value } })
              }
            />
          </label>
          <textarea
            className="min-h-24 w-full rounded-2xl border px-3 py-2"
            value={content.story?.body || ''}
            onChange={(e) =>
              setContent({ ...content, story: { ...content.story, body: e.target.value } })
            }
          />
          <label className="block text-sm font-bold">
            Κλείσιμο
            <textarea
              className="mt-1 min-h-20 w-full rounded-2xl border px-3 py-2"
              value={content.closing || ''}
              onChange={(e) => setContent({ ...content, closing: e.target.value })}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              loading={loading}
              onClick={() => void save()}
              className="sm:w-auto"
            >
              Αποθήκευση
            </Button>
            {selectedId && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  className="sm:w-auto"
                  onClick={() =>
                    void adminFetch<{ html: string }>(`/admin/campaigns/${selectedId}/preview`, {
                      method: 'POST',
                    })
                      .then((res) => setPreview(res.html))
                      .catch(() => setError('Η προεπισκόπηση απέτυχε.'))
                  }
                >
                  Προεπισκόπηση
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="sm:w-auto"
                  onClick={() =>
                    void adminFetch(`/admin/campaigns/${selectedId}/test`, {
                      method: 'POST',
                    })
                      .then(() => setNotice('Στάλθηκε δοκιμαστικό email στη διεύθυνση δοκιμής.'))
                      .catch(() => setError('Η δοκιμαστική αποστολή απέτυχε.'))
                  }
                >
                  Δοκιμαστική αποστολή
                </Button>
              </>
            )}
          </div>
          {selectedId && selected && ['sending', 'sent'].includes(selected.status) && (
            <div className="space-y-2 rounded-2xl border p-4 text-sm">
              <p>
                Κατάσταση: <strong>{STATUS_LABELS[selected.status]}</strong>
                {selected.sent_at ? ` · ${formatDateTime(selected.sent_at)}` : ''}
              </p>
              {stats[selected.id] && (
                <p>
                  Στάλθηκαν {stats[selected.id].sent} · παραδόθηκαν {stats[selected.id].delivered} ·
                  bounced {stats[selected.id].bounced}
                  {stats[selected.id].queued ? ` · σε αναμονή ${stats[selected.id].queued}` : ''}
                  {stats[selected.id].failed ? ` · απέτυχαν ${stats[selected.id].failed}` : ''}
                </p>
              )}
              <Button
                type="button"
                variant="secondary"
                className="sm:w-auto"
                onClick={() => void load()}
              >
                Ανανέωση
              </Button>
            </div>
          )}
          {selectedId && (!selected || !['sending', 'sent'].includes(selected.status)) && (
            <div className="space-y-2 rounded-2xl border p-4">
              {selected?.status === 'scheduled' && selected.scheduled_at && (
                <p className="text-sm">
                  Προγραμματισμένη για <strong>{formatDateTime(selected.scheduled_at)}</strong>
                </p>
              )}
              <label className="block text-sm font-bold">
                Προγραμματισμός
                <input
                  type="datetime-local"
                  className="mt-1 min-h-12 w-full rounded-2xl border px-3"
                  value={scheduleAt}
                  onChange={(e) => setScheduleAt(e.target.value)}
                />
              </label>
              <Button
                type="button"
                variant="secondary"
                className="sm:w-auto"
                onClick={() => {
                  if (!scheduleAt) {
                    setError('Διάλεξε ημερομηνία και ώρα.');
                    return;
                  }
                  void adminFetch(`/admin/campaigns/${selectedId}/schedule`, {
                    method: 'POST',
                    body: JSON.stringify({
                      subject,
                      preheader,
                      content,
                      scheduled_at: new Date(scheduleAt).toISOString(),
                    }),
                  })
                    .then(() => {
                      setNotice('Η καμπάνια προγραμματίστηκε.');
                      void load();
                    })
                    .catch(() =>
                      setError('Ο προγραμματισμός απέτυχε. Η ώρα πρέπει να είναι στο μέλλον.')
                    );
                }}
              >
                Προγραμματισμός
              </Button>
              {selected?.status === 'scheduled' && (
                <Button
                  type="button"
                  variant="secondary"
                  className="sm:w-auto"
                  onClick={() =>
                    void adminFetch(`/admin/campaigns/${selectedId}/unschedule`, {
                      method: 'POST',
                    })
                      .then(() => {
                        setNotice('Ο προγραμματισμός ακυρώθηκε. Η καμπάνια είναι ξανά πρόχειρη.');
                        void load();
                      })
                      .catch(() => setError('Η ακύρωση του προγραμματισμού απέτυχε.'))
                  }
                >
                  Ακύρωση προγραμματισμού
                </Button>
              )}
              <Button
                type="button"
                className="sm:w-auto"
                onClick={() => {
                  const count = meta?.recipient_count ?? 0;
                  const ok = window.confirm(`Θα σταλεί σε ${count} παραλήπτες. Συνέχεια;`);
                  if (!ok) return;
                  void adminFetch(`/admin/campaigns/${selectedId}/send`, {
                    method: 'POST',
                    body: JSON.stringify({ confirm: true, expected_recipients: count }),
                  })
                    .then(() => {
                      setNotice('Η αποστολή ξεκίνησε.');
                      void load();
                    })
                    .catch(() => setError('Η αποστολή δεν ξεκίνησε.'));
                }}
              >
                Αποστολή τώρα
              </Button>
              {selected && stats[selected.id] && (
                <p className="text-sm">
                  Στάλθηκαν {stats[selected.id].sent} · παραδόθηκαν {stats[selected.id].delivered} ·
                  bounced {stats[selected.id].bounced}
                  {stats[selected.id].queued ? ` · σε αναμονή ${stats[selected.id].queued}` : ''}
                  {stats[selected.id].failed ? ` · απέτυχαν ${stats[selected.id].failed}` : ''}
                </p>
              )}
            </div>
          )}
          {preview && (
            <iframe
              title="Προεπισκόπηση email"
              className="h-[480px] w-full rounded-2xl border"
              srcDoc={preview}
            />
          )}
        </section>
      </div>
    </div>
  );
};

export default NewsletterAdminPage;
