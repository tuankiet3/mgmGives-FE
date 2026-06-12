import type { LoginInput } from '@/shared/utils/validate';

export type LoginResult =
  | { status: 'success' }
  | { status: 'unconfirmed'; message: string }
  | { status: 'locked'; message: string }
  | { status: 'error'; message: string };

export function loginMock(data: LoginInput): Promise<LoginResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const { usernameOrEmail, password } = data;

      if (password !== 'Password123!') {
        resolve({
          status: 'error',
          message: 'Invalid username or password.',
        });
        return;
      }

      if (usernameOrEmail === 'confirmed@mgm-tp.com') {
        sessionStorage.setItem('mgmGives.authenticated', 'true');
        resolve({ status: 'success' });
      } else if (usernameOrEmail === 'unconfirmed@mgm-tp.com') {
        resolve({
          status: 'unconfirmed',
          message: 'Please confirm your email before logging in.',
        });
      } else if (usernameOrEmail === 'locked@mgm-tp.com') {
        resolve({
          status: 'locked',
          message:
            'Your account has been locked after 5 failed login attempts. Please try again later.',
        });
      } else {
        resolve({
          status: 'error',
          message: 'Invalid username or password.',
        });
      }
    }, 800);
  });
}

export function resendConfirmationMock(_email: string): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve();
    }, 1000);
  });
}
