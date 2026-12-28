import { SKIP_CODE_HASH } from './skipCodeHash.js';

// The readable code is never stored: only a salted, slow hash of it is in the project.
// Set a new code with `npm run skipcode`.
const ITERATIONS = 600000;
export const MIN_CODE_LENGTH = 6;
export const normalizeSkipCode = (code) => String(code).trim().toUpperCase();

const toHex = (bytes) => [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => Uint8Array.from(hex.match(/../g) ?? [], (pair) => parseInt(pair, 16));

async function derive(code, salt) {
  const { subtle } = globalThis.crypto;
  const text = new globalThis.TextEncoder().encode(normalizeSkipCode(code));
  const key = await subtle.importKey('raw', text, 'PBKDF2', false, ['deriveBits']);
  const options = { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: ITERATIONS };
  return toHex(new Uint8Array(await subtle.deriveBits(options, key, 256)));
}

export async function createSkipCodeHash(code) {
  const salt = toHex(globalThis.crypto.getRandomValues(new Uint8Array(16)));
  return `${salt}:${await derive(code, salt)}`;
}

export async function checkSkipCode(code, stored = SKIP_CODE_HASH) {
  if (!stored || !normalizeSkipCode(code)) return false;
  const [salt, hash] = stored.split(':');
  return (await derive(code, salt)) === hash;
}
export const skipCodeIsSet = (stored = SKIP_CODE_HASH) => !!stored;
