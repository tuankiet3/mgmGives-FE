import { describe, expect, it } from 'vitest';
import { setShortLivedCookie } from './cookie';

describe('setShortLivedCookie', () => {
  it('encodes a same-origin redirect path', () => {
    setShortLivedCookie('oauth_redirect', '/campaigns/42?tab=tasks', 600);

    expect(document.cookie).toContain('oauth_redirect=%2Fcampaigns%2F42%3Ftab%3Dtasks');
  });

  it('rejects cookie names that could inject attributes', () => {
    expect(() => setShortLivedCookie('oauth_redirect; Secure', '/', 600)).toThrow(
      'Cookie name contains unsupported characters',
    );
  });

  it('rejects invalid max-age values', () => {
    expect(() => setShortLivedCookie('oauth_redirect', '/', 0)).toThrow(
      'Cookie max age must be a positive integer',
    );
  });
});
