import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, GoogleIcon, Input, Label } from '@/shared/components/ui';
import { ROUTES } from '@/shared/constants/routes';
import { type LoginInput, loginSchema } from '@/shared/utils/validate';
import { getGoogleOAuthLoginUrl, setGoogleOAuthRedirectCookie } from '../api';
import { useAuthUser } from '../hooks';
import { useLoginMutation } from '../hooks/useLoginMutation';

export function LoginForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refetch: refetchUser } = useAuthUser();
  const loginMutation = useLoginMutation();
  const redirectParam = searchParams.get('redirect');
  const storedRedirect = window.localStorage.getItem('mgmGivesAuthRedirect');
  const safeRedirect =
    redirectParam?.startsWith('/') && !redirectParam.startsWith('//')
      ? redirectParam
      : storedRedirect?.startsWith('/') && !storedRedirect.startsWith('//')
        ? storedRedirect
        : null;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (formData: LoginInput) => {
    const result = await loginMutation.mutateAsync(formData).catch(() => null);
    if (result !== null) {
      const { data: user } = await refetchUser();
      if (safeRedirect && user?.role !== 'ADMIN') {
        window.localStorage.removeItem('mgmGivesAuthRedirect');
        navigate(safeRedirect);
        return;
      }
      navigate(user?.role === 'ADMIN' ? ROUTES.ADMIN : ROUTES.DASHBOARD);
    }
  };

  const errorMessage =
    loginMutation.error?.message ||
    (searchParams.get('oauthError') === 'true' ? 'Google sign-in failed. Please try again.' : null);
  const handleGoogleLogin = () => {
    if (safeRedirect) {
      window.localStorage.setItem('mgmGivesAuthRedirect', safeRedirect);
      setGoogleOAuthRedirectCookie(safeRedirect);
    }
    window.location.assign(getGoogleOAuthLoginUrl());
  };

  return (
    <form className="w-full space-y-4 text-left" onSubmit={handleSubmit(onSubmit)}>
      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="m-0 font-medium leading-5">{errorMessage}</p>
        </div>
      )}

      {loginMutation.isSuccess && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900/30 dark:bg-green-950/20 dark:text-green-400"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <p className="m-0 font-medium leading-5">Logged in successfully! Redirecting...</p>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="text"
          className="h-12 rounded-xl border-white/25 bg-white/14 text-white shadow-inner shadow-white/5 backdrop-blur placeholder:text-white/55 focus:bg-white/20"
          placeholder="e.g. confirmed@example.com"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? 'email-error' : undefined}
          {...register('email')}
        />
        {errors.email && (
          <p id="email-error" className="text-xs text-red-500 font-medium">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password" className="mb-0">
            Password
          </Label>
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-blue-100 hover:text-white hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Input
          id="password"
          type="password"
          className="h-12 rounded-xl border-white/25 bg-white/14 text-white shadow-inner shadow-white/5 backdrop-blur placeholder:text-white/55 focus:bg-white/20"
          placeholder="••••••••"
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
        disabled={loginMutation.isPending}
        className="h-12 w-full rounded-xl bg-primary text-base font-extrabold shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-700 hover:shadow-primary/20 active:scale-[0.98] cursor-pointer"
      >
        {loginMutation.isPending ? 'Logging in...' : 'Log in'}
      </Button>

      <div className="flex items-center gap-3" aria-hidden="true">
        <div className="h-px flex-1 bg-white/20" />
        <span className="text-xs font-bold uppercase text-white/60">or</span>
        <div className="h-px flex-1 bg-white/20" />
      </div>

      <Button
        type="button"
        variant="outline"
        className="h-12 w-full rounded-xl border-white/25 bg-white/12 text-base font-bold text-white backdrop-blur hover:bg-white/20"
        onClick={handleGoogleLogin}
      >
        <GoogleIcon />
        Continue with Google
      </Button>

      <p className="mt-4 text-center text-sm text-white/72">
        Don't have an account?{' '}
        <Link
          to={
            safeRedirect
              ? `${ROUTES.REGISTER}?redirect=${encodeURIComponent(safeRedirect)}`
              : ROUTES.REGISTER
          }
          className="font-bold text-white hover:underline"
        >
          Create account
        </Link>
      </p>
    </form>
  );
}
