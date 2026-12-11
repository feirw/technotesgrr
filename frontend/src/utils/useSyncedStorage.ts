import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  fetchUserProgress,
  readProgressLocal,
  saveUserProgress,
  writeProgressLocal,
} from '@/lib/progressSync';
import { resolveRemoteProgress } from '@/utils/progressMerge';

const PUSH_DEBOUNCE_MS = 800;

/**
 * State που μένει στον λογαριασμό. Στη συσκευή κρατάμε αντίγραφο για να ανοίγει αμέσως,
 * και στο login φορτώνουμε ό,τι έχει αποθηκευτεί για αυτό το προφίλ (ώστε να ακολουθεί
 * και σε άλλη συσκευή). Το τρίτο στοιχείο γίνεται true αφού ολοκληρωθεί η ανάγνωση
 * από τον λογαριασμό.
 */
export function useSyncedStorage<T>(
  key: string,
  defaultValue: T
): [T, React.Dispatch<React.SetStateAction<T>>, boolean] {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const defaultRef = useRef(defaultValue);
  const [value, setValue] = useState<T>(() => readProgressLocal(userId, key, defaultRef.current));
  const [synced, setSynced] = useState(false);

  const valueRef = useRef(value);
  valueRef.current = value;
  const snapshotRef = useRef(value);
  const dirtyRef = useRef(false);
  const skipNextPushRef = useRef(false);

  useEffect(() => {
    if (!userId) {
      setSynced(false);
      const local = readProgressLocal(null, key, defaultRef.current);
      setValue((prev) => (Object.is(prev, local) ? prev : local));
      return;
    }

    let cancelled = false;
    const local = readProgressLocal(userId, key, defaultRef.current);
    snapshotRef.current = local;
    dirtyRef.current = false;
    setSynced(false);
    setValue((prev) => {
      if (Object.is(prev, local)) {
        skipNextPushRef.current = false;
        return prev;
      }
      skipNextPushRef.current = true;
      return local;
    });

    fetchUserProgress<T>(key)
      .then((remote) => {
        if (cancelled) return;
        const resolved = resolveRemoteProgress({
          remote,
          local,
          dirty: dirtyRef.current,
        });
        if (resolved.uploadLocal) {
          setSynced(true);
          void saveUserProgress(key, local).catch(() => {
            // Αν ο πίνακας δεν είναι έτοιμος, η πρόοδος μένει τοπικά μέχρι την επόμενη αλλαγή.
          });
          return;
        }
        if (!dirtyRef.current && remote !== null && remote !== undefined) {
          skipNextPushRef.current = true;
          snapshotRef.current = resolved.value;
          setValue(resolved.value);
        }
        setSynced(true);
      })
      .catch(() => {
        if (!cancelled) setSynced(true);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, key]);

  useEffect(() => {
    writeProgressLocal(userId, key, value);

    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    if (!userId || !synced) {
      if (!synced && !Object.is(value, snapshotRef.current)) dirtyRef.current = true;
      return;
    }

    const timer = window.setTimeout(() => {
      void saveUserProgress(key, valueRef.current).catch(() => {
        // best-effort: το τοπικό αντίγραφο έχει ήδη γραφτεί.
      });
    }, PUSH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [value, userId, key, synced]);

  return [value, setValue, synced];
}
