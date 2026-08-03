import type { NavigateOptions } from 'react-router';

export function toSafeInternalPath(value: string | null | undefined): string | null {
  if (!value?.startsWith('/') || value.startsWith('//')) return null;

  try {
    const parsedUrl = new URL(value, window.location.origin);
    if (parsedUrl.origin !== window.location.origin) return null;

    return `${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
  } catch {
    return null;
  }
}

export function firstSafeInternalPath(...values: Array<string | null | undefined>): string | null {
  for (const value of values) {
    const safePath = toSafeInternalPath(value);
    if (safePath) return safePath;
  }

  return null;
}

/**
 * Safely navigates to a URL. If the URL contains `rejectedDonationId`,
 * it strips it from the URL parameters and adds it to the navigation state
 * so it is not visible in the browser's address bar.
 */
export function navigateNotification(
  navigate: (path: string, options?: NavigateOptions) => void,
  linkUrl: string,
) {
  if (linkUrl.includes('rejectedDonationId=')) {
    try {
      const urlObj = new URL(linkUrl, window.location.origin);
      const rejectedDonationId = urlObj.searchParams.get('rejectedDonationId');
      if (rejectedDonationId) {
        urlObj.searchParams.delete('rejectedDonationId');
        const cleanPath = urlObj.pathname + urlObj.search;
        navigate(cleanPath, {
          state: { rejectedDonationId: Number(rejectedDonationId) },
        });
        return;
      }
    } catch (e) {
      console.error('Failed to parse notification URL:', e);
    }
  }
  navigate(linkUrl);
}
