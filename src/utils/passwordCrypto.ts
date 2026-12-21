import { sha256Hex } from './adminAccounts';

const PBKDF2_PREFIX = 'pbkdf2_v1$';
const SHA256_PREFIX = 'sha256_v1$';
const PBKDF2_ITERATIONS = 100_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

function randomSaltHex(byteLen = 16): string {
  const buf = new Uint8Array(byteLen);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    throw new Error('Secure random generator is unavailable in this environment.');
  }
  return bytesToHex(buf);
}

export function isHashedPassword(stored: string): boolean {
  return stored.startsWith(PBKDF2_PREFIX);
}

export async function hashPasswordPBKDF2(password: string): Promise<string> {
  const clean = password.trim();
  const saltHex = randomSaltHex(16); // 32 hex chars

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const saltBytes = hexToBytes(saltHex)!;
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(clean),
        { name: 'PBKDF2' },
        false,
        ['deriveBits']
      );
      const derivedBits = await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: saltBytes.buffer as ArrayBuffer,
          iterations: PBKDF2_ITERATIONS,
          hash: 'SHA-256',
        },
        keyMaterial,
        256
      );
      const hashHex = bytesToHex(new Uint8Array(derivedBits));
      // 10 + 32 + 1 + 64 = 107 chars (fits cleanly within Firestore <= 120 char limit)
      return `${PBKDF2_PREFIX}${saltHex}$${hashHex}`;
    } catch {
      // Fallback below if subtle.deriveBits fails in restricted context
    }
  }

  let acc = sha256Hex(`${saltHex}:${clean}`);
  for (let i = 0; i < 1024; i++) {
    acc = sha256Hex(`${acc}:${saltHex}:${clean}`);
  }
  return `${SHA256_PREFIX}${saltHex}$${acc}`;
}

export async function verifyPasswordPBKDF2(
  password: string,
  stored: string
): Promise<{ ok: boolean; needsRehash: boolean }> {
  const clean = password.trim();
  if (!clean || !stored) return { ok: false, needsRehash: false };

  if (stored.startsWith(PBKDF2_PREFIX)) {
    const rest = stored.slice(PBKDF2_PREFIX.length);
    const sep = rest.indexOf('$');
    if (sep <= 0) return { ok: false, needsRehash: false };
    const saltHex = rest.slice(0, sep);
    const expectedHex = rest.slice(sep + 1);
    const saltBytes = hexToBytes(saltHex);
    if (!saltBytes || expectedHex.length !== 64) return { ok: false, needsRehash: false };

    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(clean),
        { name: 'PBKDF2' },
        false,
        ['deriveBits']
      );
      const derivedBits = await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: saltBytes.buffer as ArrayBuffer,
          iterations: PBKDF2_ITERATIONS,
          hash: 'SHA-256',
        },
        keyMaterial,
        256
      );
      const derivedHex = bytesToHex(new Uint8Array(derivedBits));
      return { ok: timingSafeEqualStr(derivedHex, expectedHex), needsRehash: false };
    }
    return { ok: false, needsRehash: false };
  }

  if (stored.startsWith(SHA256_PREFIX)) {
    const rest = stored.slice(SHA256_PREFIX.length);
    const sep = rest.indexOf('$');
    if (sep <= 0) return { ok: false, needsRehash: false };
    const saltHex = rest.slice(0, sep);
    const expectedHex = rest.slice(sep + 1);
    let acc = sha256Hex(`${saltHex}:${clean}`);
    for (let i = 0; i < 1024; i++) {
      acc = sha256Hex(`${acc}:${saltHex}:${clean}`);
    }
    return { ok: timingSafeEqualStr(acc, expectedHex), needsRehash: true };
  }

  // Legacy plaintext migration support: verify once and flag for immediate PBKDF2 upgrade
  return { ok: timingSafeEqualStr(clean, stored), needsRehash: true };
}

export function sanitizeAvatarUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 512);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 512);
    }
  } catch {
    return '';
  }
  return '';
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizePlainObject<T>(val: unknown, maxDepth = 5): T | undefined {
  if (val === null || val === undefined) return undefined;
  if (typeof val !== 'object') return val as T;
  if (maxDepth <= 0) return undefined;
  if (Array.isArray(val)) {
    return val.map((item) => sanitizePlainObject(item, maxDepth - 1)) as unknown as T;
  }
  const out: Record<string, unknown> = Object.create(null);
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (UNSAFE_KEYS.has(k)) continue;
    out[k] = sanitizePlainObject(v, maxDepth - 1);
  }
  return Object.assign({}, out) as T;
}
