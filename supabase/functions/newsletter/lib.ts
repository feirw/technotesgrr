// Βοηθητικά χωρίς εξαρτήσεις: tokens, υπογραφή webhook Resend, έλεγχοι εισόδου.

const encoder = new TextEncoder();

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string): boolean {
  return value.length >= 3 && value.length <= 254 && EMAIL_RE.test(value);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function toBase64(buffer: ArrayBuffer): string {
  let binary = '';
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function hmac(key: Uint8Array, data: Uint8Array): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key as BufferSource,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return crypto.subtle.sign('HMAC', cryptoKey, data as BufferSource);
}

/** Τυχαίο token για σύνδεσμο (32 bytes, base64url). Στη βάση μπαίνει μόνο το hash του. */
export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return toBase64(bytes.buffer).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function hashToken(token: string, secret: string): Promise<string> {
  if (secret) return toHex(await hmac(encoder.encode(secret), encoder.encode(token)));
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(token)));
}

/** Σύγκριση σε σταθερό χρόνο, για secrets και υπογραφές. */
export function timingSafeEqual(a: string, b: string): boolean {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  return diff === 0;
}

/** Υπογραφή webhook του Resend (μορφή Svix): base64(HMAC(secret, id.timestamp.body)). */
export async function verifyResendSignature(
  secret: string,
  headers: Headers,
  payload: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): Promise<boolean> {
  const id = headers.get('svix-id') ?? headers.get('webhook-id');
  const timestamp = headers.get('svix-timestamp') ?? headers.get('webhook-timestamp');
  const signature = headers.get('svix-signature') ?? headers.get('webhook-signature');
  if (!secret || !id || !timestamp || !signature) return false;
  const ts = Number.parseInt(timestamp, 10);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > 300) return false;
  const raw = secret.startsWith('whsec_') ? secret.slice('whsec_'.length) : secret;
  let key: Uint8Array;
  try {
    key = fromBase64(raw);
  } catch {
    key = encoder.encode(secret);
  }
  const expected = toBase64(await hmac(key, encoder.encode(`${id}.${timestamp}.${payload}`)));
  return signature
    .split(' ')
    .map((part) => part.split(',').slice(-1)[0])
    .some((value) => timingSafeEqual(value, expected));
}

export async function signForTest(secret: string, id: string, timestamp: string, payload: string) {
  const raw = secret.startsWith('whsec_') ? secret.slice('whsec_'.length) : secret;
  return `v1,${toBase64(await hmac(fromBase64(raw), encoder.encode(`${id}.${timestamp}.${payload}`)))}`;
}
