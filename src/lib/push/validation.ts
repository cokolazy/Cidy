const ALLOWED_PUSH_HOST_SUFFIXES = [
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
  "wns.windows.com",
  "android.googleapis.com",
] as const;

const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+={0,2}$/;
const IPV4_LITERAL = /^\d{1,3}(?:\.\d{1,3}){3}$/;

export const MAX_PUSH_ENDPOINT_LENGTH = 2048;
export const MAX_PUSH_KEY_LENGTH = 256;
export const MAX_SUBSCRIPTIONS_PER_USER = 10;

export function isAllowedPushEndpoint(raw: string): boolean {
  if (!raw || raw.length > MAX_PUSH_ENDPOINT_LENGTH) return false;

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    if (parsed.port && parsed.port !== "443") return false;
    if (parsed.username || parsed.password) return false;

    const host = parsed.hostname.toLowerCase();
    // Tolak IP literal (IPv4 / IPv6 bracketed) dan localhost
    if (!host || host.includes(":") || IPV4_LITERAL.test(host)) return false;

    return ALLOWED_PUSH_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

export function isValidPushKey(
  raw: string,
  minLength = 16,
  maxLength = MAX_PUSH_KEY_LENGTH
): boolean {
  if (!raw || raw.length < minLength || raw.length > maxLength) return false;
  return BASE64URL_PATTERN.test(raw);
}

export function validatePushSubscriptionInput(input: {
  endpoint?: string;
  p256dh?: string;
  auth?: string;
}): { ok: true } | { ok: false; error: string } {
  const endpoint = input.endpoint?.trim() ?? "";
  const p256dh = input.p256dh?.trim() ?? "";
  const auth = input.auth?.trim() ?? "";

  if (!endpoint || !p256dh || !auth) {
    return { ok: false, error: "Data subscription push tidak lengkap." };
  }

  if (!isAllowedPushEndpoint(endpoint)) {
    return {
      ok: false,
      error: "Endpoint Web Push tidak berasal dari layanan push yang didukung.",
    };
  }

  if (!isValidPushKey(p256dh, 64, MAX_PUSH_KEY_LENGTH)) {
    return { ok: false, error: "Format kunci p256dh tidak valid." };
  }

  if (!isValidPushKey(auth, 16, MAX_PUSH_KEY_LENGTH)) {
    return { ok: false, error: "Format kunci auth tidak valid." };
  }

  return { ok: true };
}
