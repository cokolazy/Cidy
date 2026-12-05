const CONTROL_OR_BACKSLASH = /[\\\u0000-\u001f\u007f]/;
const HAS_SCHEME_PREFIX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * Hanya izinkan path internal yang aman untuk redirect pasca-login.
 * Menolak backslash, karakter kontrol, protocol-relative //, dan rute /api/.
 */
export function sanitizeNextPath(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "/";
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    CONTROL_OR_BACKSLASH.test(trimmed)
  ) {
    return "/";
  }

  try {
    const parsed = new URL(trimmed, "https://cidy.local");
    if (
      parsed.origin !== "https://cidy.local" ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("/api/")
    ) {
      return "/";
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}

/**
 * Validasi URL eksternal agar hanya mengizinkan protokol http: atau https:.
 * Menolak javascript:, data:, vbscript:, file:, dan skema kustom lainnya.
 */
export function sanitizeExternalUrl(
  raw: string | null | undefined,
  options?: { autoHttps?: boolean }
): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed.startsWith("//") ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return null;
  }

  const candidate =
    options?.autoHttps && !HAS_SCHEME_PREFIX.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
