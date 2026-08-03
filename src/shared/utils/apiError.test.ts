import { describe, expect, it } from 'vitest';

import { getApiErrorMessage } from './apiError';

describe('getApiErrorMessage', () => {
  it('returns the first validation message from an API response', () => {
    const error = {
      response: {
        data: {
          message: 'Validation failed',
          result: { email: 'Email is already registered', phone: 'Phone is invalid' },
        },
      },
    };

    expect(getApiErrorMessage(error, 'Fallback')).toBe('Email is already registered');
  });

  it('returns the response message when there are no field errors', () => {
    const error = { response: { data: { message: 'Campaign not found' } } };

    expect(getApiErrorMessage(error, 'Fallback')).toBe('Campaign not found');
  });

  it('supports top-level application errors', () => {
    expect(getApiErrorMessage({ message: 'Request timed out' }, 'Fallback')).toBe(
      'Request timed out',
    );
  });

  it.each([
    null,
    undefined,
    'network error',
    {},
    { message: '   ' },
  ])('uses the fallback for an unsupported payload', (error) => {
    expect(getApiErrorMessage(error, 'Please try again')).toBe('Please try again');
  });
});
