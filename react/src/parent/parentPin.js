const PREFIX = 'laurickaParentPinV1:';
export const isValidParentPin = pin => typeof pin === 'string' && pin.length === 4 && /^[0-9]{4}$/.test(pin);
const hex = bytes => Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');

function readRecord(scope) {
  const raw = localStorage.getItem(PREFIX + scope);
  if (!raw) return null;
  const record = JSON.parse(raw);
  if (!/^[a-f0-9]{32}$/.test(record?.salt) || !/^[a-f0-9]{64}$/.test(record?.hash)) {
    throw new Error('Záznam PIN-u nie je platný.');
  }
  return record;
}

async function hashPin(pin, salt) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const digest = await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: encoder.encode(salt), iterations: 120000, hash: 'SHA-256'
  }, key, 256);
  return hex(new Uint8Array(digest));
}

export function hasParentPin(scope) {
  return Boolean(readRecord(scope));
}

export async function setupParentPin(scope, pin) {
  if (!scope || !isValidParentPin(pin) || readRecord(scope)) return false;
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await hashPin(pin, salt);
  if (readRecord(scope)) return false;
  localStorage.setItem(PREFIX + scope, JSON.stringify({ salt, hash }));
  return true;
}

export async function checkParentPin(scope, pin) {
  if (!scope || !isValidParentPin(pin)) return false;
  const record = readRecord(scope);
  return Boolean(record && (await hashPin(pin, record.salt)) === record.hash);
}
