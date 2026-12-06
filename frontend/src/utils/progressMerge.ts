/**
 * Όταν φορτώνει ο λογαριασμός: αν ο μαθητής πρόλαβε να αλλάξει κάτι, μένει η τοπική
 * αλλαγή. Αλλιώς κερδίζει ό,τι υπάρχει στον λογαριασμό. Άδειος λογαριασμός ανεβάζει
 * το τοπικό αντίγραφο.
 */
export function resolveRemoteProgress<T>(options: {
  remote: T | null | undefined;
  local: T;
  dirty: boolean;
}): { value: T; uploadLocal: boolean } {
  if (options.dirty) return { value: options.local, uploadLocal: false };
  if (options.remote !== null && options.remote !== undefined) {
    return { value: options.remote, uploadLocal: false };
  }
  return { value: options.local, uploadLocal: true };
}
