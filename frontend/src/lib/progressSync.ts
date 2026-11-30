import { supabase } from '@/lib/supabase';

/** Τοπικό αντίγραφο ανά λογαριασμό, ώστε δύο προφίλ στον ίδιο browser να μη μοιράζονται πρόοδο. */
export function progressLocalKey(userId: string, key: string): string {
  return `tn-progress:${userId}:${key}`;
}

const LEGACY_CLAIMED_KEY = 'tn-progress-legacy-claimed';

function readJson<T>(storageKey: string): T | undefined {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return undefined;
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

/**
 * Διαβάζει πρώτα το αντίγραφο αυτού του λογαριασμού. Το παλιό κλειδί (χωρίς user id)
 * το παίρνει μόνο ο πρώτος λογαριασμός που συνδεθεί σε αυτή τη συσκευή.
 */
export function readProgressLocal<T>(userId: string | null, key: string, fallback: T): T {
  if (!userId) {
    const loggedOut = readJson<T>(key);
    return loggedOut === undefined ? fallback : loggedOut;
  }
  const scoped = readJson<T>(progressLocalKey(userId, key));
  if (scoped !== undefined) return scoped;

  try {
    const claimedBy = localStorage.getItem(LEGACY_CLAIMED_KEY);
    if (claimedBy && claimedBy !== userId) return fallback;
    const legacy = readJson<T>(key);
    if (legacy === undefined) return fallback;
    if (!claimedBy) localStorage.setItem(LEGACY_CLAIMED_KEY, userId);
    return legacy;
  } catch {
    return fallback;
  }
}

export function writeProgressLocal(userId: string | null, key: string, value: unknown): void {
  try {
    const storageKey = userId ? progressLocalKey(userId, key) : key;
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // localStorage γεμάτο ή μπλοκαρισμένο — ο server μένει η πηγή αλήθειας.
  }
}

export async function fetchUserProgress<T>(key: string): Promise<T | null> {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return null;

  const { data, error } = await supabase
    .from('user_progress')
    .select('data')
    .eq('user_id', userId)
    .eq('key', key)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return (data.data ?? null) as T | null;
}

export async function saveUserProgress(key: string, value: unknown): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return;
  const { error } = await supabase.from('user_progress').upsert(
    {
      user_id: userId,
      key,
      data: value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,key' }
  );
  if (error) throw error;
}

/** Σβήνει τα τοπικά αντίγραφα προόδου ενός λογαριασμού (π.χ. μετά τη διαγραφή του). */
export function clearProgressLocal(userId: string): void {
  try {
    const prefix = progressLocalKey(userId, '');
    const doomed: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) doomed.push(key);
    }
    doomed.forEach((key) => localStorage.removeItem(key));
    if (localStorage.getItem(LEGACY_CLAIMED_KEY) === userId) {
      localStorage.removeItem(LEGACY_CLAIMED_KEY);
    }
  } catch {
    // storage unavailable
  }
}
