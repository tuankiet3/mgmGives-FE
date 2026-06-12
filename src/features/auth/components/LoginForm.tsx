import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Input, Label } from '@/shared/components/ui/';
import { type LoginInput, loginSchema } from '@/shared/utils/validate';
import { loginMock, resendConfirmationMock } from '../api/mockAuth';

export function LoginForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [globalSuccess, setGlobalSuccess] = useState<string | null>(null);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: {
      usernameOrEmail: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setGlobalError(null);
    setGlobalSuccess(null);
    setUnconfirmedEmail(null);

    try {
      const result = await loginMock(data);
      if (result.status === 'success') {
        setGlobalSuccess('Logged in successfully! Redirecting...');
        const redirectUrl = searchParams.get('redirect') || '/';
        setTimeout(() => {
          navigate(redirectUrl);
        }, 1000);
      } else if (result.status === 'unconfirmed') {
        setGlobalError(result.message);
        setUnconfirmedEmail(data.usernameOrEmail);
      } else {
        setGlobalError(result.message);
      }
    } catch (_error) {
      setGlobalError('Something went wrong. Please try again.');
    }
  };

  const handleResendConfirmation = async () => {
    if (!unconfirmedEmail) return;
    setIsResending(true);
    setGlobalError(null);
    setGlobalSuccess(null);

    try {
      await resendConfirmationMock(unconfirmedEmail);
      setGlobalSuccess('Confirmation email has been resent. Please check your inbox.');
      setUnconfirmedEmail(null);
    } catch (_error) {
      setGlobalError('Failed to resend confirmation email. Please try again later.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <form className="space-y-4 text-left w-full" onSubmit={handleSubmit(onSubmit)}>
      {globalError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-1.5">
            <p className="font-medium">{globalError}</p>
            {unconfirmedEmail && (
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={isResending}
                className="text-xs font-semibold text-primary underline hover:text-primary/80 disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
              >
                {isResending ? 'Resending...' : 'Resend confirmation email'}
              </button>
            )}
          </div>
        </div>
      )}

      {globalSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900/30 dark:bg-green-950/20 dark:text-green-400"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
          <p className="font-medium">{globalSuccess}</p>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="usernameOrEmail" required>
          Username or Email
        </Label>
        <Input
          id="usernameOrEmail"
          type="text"
          className="h-11"
          placeholder="e.g. confirmed@mgm-tp.com"
          error={!!errors.usernameOrEmail}
          aria-invalid={!!errors.usernameOrEmail}
          aria-describedby={errors.usernameOrEmail ? 'usernameOrEmail-error' : undefined}
          {...register('usernameOrEmail')}
        />
        {errors.usernameOrEmail && (
          <p id="usernameOrEmail-error" className="text-xs text-red-500 font-medium">
            {errors.usernameOrEmail.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password" required className="mb-0">
            Password
          </Label>
          <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Input
          id="password"
          type="password"
          className="h-11"
          placeholder="••••••••"
          error={!!errors.password}
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? 'password-error' : undefined}
          {...register('password')}
        />
        {errors.password && (
          <p id="password-error" className="text-xs text-red-500 font-medium">
            {errors.password.message}
          </p>
        )}
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-11 w-full text-base font-semibold shadow-md bg-gradient-to-r from-primary to-[oklch(0.5_0.22_265)] hover:shadow-lg hover:shadow-primary/20 active:scale-[0.98] transition-all cursor-pointer"
      >
        {isSubmitting ? 'Logging in...' : 'Log in'}
      </Button>

      <p className="text-center text-sm text-muted-foreground mt-4">
        Don't have an account?{' '}
        <Link to="/register" className="font-medium text-primary hover:underline">
          Create account
        </Link>
      </p>
    </form>
  );
}
