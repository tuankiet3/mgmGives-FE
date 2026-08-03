import { describe, expect, it } from 'vitest';
import { firstSafeInternalPath, toSafeInternalPath } from './navigation';

describe('toSafeInternalPath', () => {
  it('keeps a same-origin path with its query and fragment', () => {
    expect(toSafeInternalPath('/campaigns/42?tab=tasks#activity')).toBe(
      '/campaigns/42?tab=tasks#activity',
    );
  });

  it.each([
    'https://attacker.example/steal',
    '//attacker.example/steal',
    '/\\attacker.example/steal',
    'javascript:alert(1)',
    'campaigns/42',
    '',
  ])('rejects unsafe redirect value %s', (value) => {
    expect(toSafeInternalPath(value)).toBeNull();
  });

  it('returns null for absent values', () => {
    expect(toSafeInternalPath(null)).toBeNull();
    expect(toSafeInternalPath(undefined)).toBeNull();
  });
});

describe('firstSafeInternalPath', () => {
  it('returns the first safe candidate', () => {
    expect(
      firstSafeInternalPath('//attacker.example', 'https://attacker.example', '/dashboard'),
    ).toBe('/dashboard');
  });

  it('returns null when every candidate is unsafe', () => {
    expect(firstSafeInternalPath(null, '//attacker.example', 'dashboard')).toBeNull();
  });
});
