import { describe, expect, it } from 'vitest';

import { loginSchema, registerSchema, resetPasswordSchema } from './validate';

describe('authentication validation schemas', () => {
  it('normalizes a valid registration payload', () => {
    const result = registerSchema.parse({
      fullName: '  Portfolio User  ',
      phone: '+84 901 234 567',
      email: '  USER@EXAMPLE.COM ',
      password: 'Secure1!',
      confirmPassword: 'Secure1!',
    });

    expect(result.fullName).toBe('Portfolio User');
    expect(result.email).toBe('user@example.com');
  });

  it('rejects a weak password', () => {
    const result = registerSchema.safeParse({
      fullName: 'Portfolio User',
      phone: '',
      email: 'user@example.com',
      password: 'password',
      confirmPassword: 'password',
    });

    expect(result.success).toBe(false);
  });

  it('reports a password confirmation mismatch', () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: 'Secure1!',
      confirmNewPassword: 'Different1!',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['confirmNewPassword']);
    }
  });

  it('normalizes a login email', () => {
    const result = loginSchema.parse({ email: ' USER@EXAMPLE.COM ', password: 'secret' });

    expect(result.email).toBe('user@example.com');
  });
});
