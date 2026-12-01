export interface JiraPreferences {
  siteUrl?: string;
  email?: string;
  apiToken?: string;
  defaultProject?: string;
}

const B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function encodeBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += B64_CHARS[(triplet >> 18) & 63];
    out += B64_CHARS[(triplet >> 12) & 63];
    out += i + 1 < bytes.length ? B64_CHARS[(triplet >> 6) & 63] : "=";
    out += i + 2 < bytes.length ? B64_CHARS[triplet & 63] : "=";
  }
  return out;
}

export function normalizeSiteUrl(raw?: string): string {
  const trimmed = (raw ?? "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function buildAuthHeaders(email: string, apiToken: string): Record<string, string> {
  return {
    Authorization: `Basic ${encodeBase64(`${email.trim()}:${apiToken.trim()}`)}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

export function isConfigured(prefs: JiraPreferences): boolean {
  return Boolean(
    normalizeSiteUrl(prefs.siteUrl) &&
      (prefs.email ?? "").trim() &&
      (prefs.apiToken ?? "").trim(),
  );
}
