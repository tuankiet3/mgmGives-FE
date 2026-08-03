const SAFE_COOKIE_NAME = /^[A-Za-z0-9_-]+$/;

export function setShortLivedCookie(name: string, value: string, maxAgeSeconds: number) {
  if (!SAFE_COOKIE_NAME.test(name)) {
    throw new Error('Cookie name contains unsupported characters');
  }
  if (!Number.isSafeInteger(maxAgeSeconds) || maxAgeSeconds <= 0) {
    throw new Error('Cookie max age must be a positive integer');
  }

  const secureAttribute = window.location.protocol === 'https:' ? '; Secure' : '';

  // biome-ignore lint/suspicious/noDocumentCookie: OAuth navigation requires a synchronous cookie write.
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax${secureAttribute}`;
}
