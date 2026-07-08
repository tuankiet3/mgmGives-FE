import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, LogIn } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import { ROUTES } from '@/shared/constants/routes';
import { type LoginInput, loginSchema } from '@/shared/utils/validate';
import { getGoogleOAuthLoginUrl } from '../api';
import { useAuthUser } from '../hooks';
import { useLoginMutation } from '../hooks/useLoginMutation';

export function LoginForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refetch: refetchUser } = useAuthUser();
  const loginMutation = useLoginMutation();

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
      navigate(user?.role === 'ADMIN' ? ROUTES.ADMIN : ROUTES.DEFAULT);
    }
  };

  const errorMessage =
    loginMutation.error?.message ||
    (searchParams.get('oauthError') === 'true' ? 'Google sign-in failed. Please try again.' : null);
  const handleGoogleLogin = () => {
    window.location.assign(getGoogleOAuthLoginUrl());
  };

  return (
    <form className="space-y-4 text-left w-full" onSubmit={handleSubmit(onSubmit)}>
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
          className="h-11"
          placeholder="e.g. confirmed@mgm-tp.com"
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
          <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Input
          id="password"
          type="password"
          className="h-11"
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
        className="h-11 w-full text-base font-semibold shadow-md bg-gradient-to-r from-primary to-[oklch(0.5_0.22_265)] hover:shadow-lg hover:shadow-primary/20 active:scale-[0.98] transition-all cursor-pointer"
      >
        {loginMutation.isPending ? 'Logging in...' : 'Log in'}
      </Button>

      <div className="flex items-center gap-3" aria-hidden="true">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs font-medium uppercase text-muted-foreground">or</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <Button
        type="button"
        variant="outline"
        className="h-11 w-full text-base font-semibold"
        onClick={handleGoogleLogin}
      >
        <LogIn className="h-5 w-5" />
        Log in with Google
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
