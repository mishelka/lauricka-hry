const DEVICE_PREFIX = 'laurickaPinDeviceV1:';
const USER_PREFIX = 'laurickaPinUserV1:';
const LINK_CODE = /^[0-9a-f]{64}$/;

export const PIN_LENGTH = 4;
export const PIN_PATTERN = '[0-9]{4}';
const PIN = new RegExp(`^${PIN_PATTERN}$`);

function hex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function getPinCredentials(username, pin, { register = false, linkCode } = {}) {
  if (typeof pin !== 'string' || pin.length !== PIN_LENGTH || !PIN.test(pin)) return null;

  const key = DEVICE_PREFIX + username;
  let code = linkCode ?? localStorage.getItem(key);
  if (!LINK_CODE.test(code ?? '')) {
    if (!register) return null;
    code = hex(crypto.getRandomValues(new Uint8Array(32)));
    // Keep the code before registration in case the server accepts it but the response is lost.
    localStorage.setItem(key, code);
  }

  // The PIN is never used as a standalone Convex password.
  const input = new TextEncoder().encode(JSON.stringify([code, username, pin]));
  const password = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', input)));
  return { password, code };
}

export function rememberPinDevice(userId, username, code) {
  localStorage.setItem(DEVICE_PREFIX + username, code);
  localStorage.setItem(USER_PREFIX + userId, username);
}

export function getPinLinkCode(userId) {
  try {
    const username = localStorage.getItem(USER_PREFIX + userId);
    return username && localStorage.getItem(DEVICE_PREFIX + username);
  } catch {
    return null;
  }
}
