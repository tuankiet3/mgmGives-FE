import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Circle } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { AuthLayout, VerifyEmailSent } from '@/features/auth/components/';
import { Button, Input, Label } from '@/shared/components/ui/';
import { type RegisterInput, registerSchema } from '@/shared/utils/validate';
import { useRegisterMutation } from '../hooks/useRegisterMutation';

export default function RegisterPage() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);

  const { mutate, isPending } = useRegisterMutation({
    onSuccess: (_data, variables) => {
      setSubmittedEmail(variables.email);
      setIsSubmitted(true);
    },
    onError: (err) => {
      setError(err.message ?? 'Something went wrong. Please try again.');
    },
  });

  const { mutate: resend, isPending: isResending } = useRegisterMutation({
    onSuccess: () => {
      setResendSuccess(true);
      setResendError(null);
    },
    onError: (err) => {
      setResendSuccess(false);
      setResendError(err.message ?? 'Failed to resend verification email. Please try again.');
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    getValues,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: {
      fullName: 'Nguyen Nguyen',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const passwordValue = watch('password', '');
  const hasMinLength = passwordValue.length >= 8;
  const hasUppercase = /[A-Z]/.test(passwordValue);
  const hasNumber = /\d/.test(passwordValue);
  const hasSpecialChar = /[^A-Za-z0-9]/.test(passwordValue);

  const onSubmit = (formData: RegisterInput) => {
    setError(null);
    setResendSuccess(false);
    setResendError(null);
    mutate({
      fullName: formData.fullName,
      email: formData.email,
      password: formData.password,
    });
  };

  const handleResend = () => {
    setResendSuccess(false);
    setResendError(null);
    const values = getValues();
    resend({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
    });
  };

  if (isSubmitted) {
    return (
      <VerifyEmailSent
        email={submittedEmail}
        onResend={handleResend}
        onBack={() => {
          setIsSubmitted(false);
          setResendSuccess(false);
          setResendError(null);
        }}
        isResending={isResending}
        resendSuccess={resendSuccess}
        resendError={resendError}
      />
    );
  }

  return (
    <AuthLayout
      title="Join mgmGives"
      subtitle="Create your internal account to start giving with your colleagues."
    >
      <form className="space-y-3 text-left w-full" onSubmit={handleSubmit(onSubmit)}>
        {/* Full Name and Phone Number */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name</Label>
            <Input
              id="fullName"
              className="h-11"
              placeholder="Bao Nguyen"
              error={!!errors.fullName}
              {...register('fullName')}
            />
            {errors.fullName && (
              <p className="text-xs text-red-500 font-medium">{errors.fullName.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              id="phone"
              type="tel"
              className="h-11"
              placeholder="0901234567"
              error={!!errors.phone}
              {...register('phone')}
            />
            {errors.phone && (
              <p className="text-xs text-red-500 font-medium">{errors.phone.message}</p>
            )}
          </div>
        </div>

        {/* Email */}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            className="h-11"
            placeholder="bao.nguyen@mgm-tp.com"
            error={!!errors.email}
            {...register('email')}
          />
          {errors.email && (
            <p className="text-xs text-red-500 font-medium">{errors.email.message}</p>
          )}
        </div>

        {/* Password */}
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          {/* Dynamic Password Checklist */}
          <div className="mt-1.5 rounded-lg border border-gray-100 bg-gray-50/50 p-2.5 space-y-1.5 text-xs dark:border-gray-800 dark:bg-gray-900/20">
            <p className="font-semibold text-muted-foreground">Password must include:</p>
            <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {[
                { met: hasMinLength, label: 'At least 8 characters' },
                { met: hasUppercase, label: 'One uppercase letter' },
                { met: hasNumber, label: 'One number' },
                { met: hasSpecialChar, label: 'One special character' },
              ].map(({ met, label }) => (
                <li
                  key={label}
                  className={`flex items-center gap-1.5 font-medium transition-colors duration-200 ${met ? 'text-green-600' : 'text-muted-foreground'}`}
                >
                  {met ? (
                    <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-muted-foreground/30 shrink-0" />
                  )}
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <Input
            id="password"
            type="password"
            className="h-11"
            placeholder="••••••••"
            error={!!errors.password}
            {...register('password')}
          />
          {errors.password && (
            <p className="text-xs text-red-500 font-medium">
              {errors.password.message.includes('required')
                ? errors.password.message
                : 'Please satisfy all password requirements below.'}
            </p>
          )}
        </div>

        {/* Confirm Password */}
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            type="password"
            className="h-11"
            placeholder="••••••••"
            error={!!errors.confirmPassword}
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-red-500 font-medium">{errors.confirmPassword.message}</p>
          )}
        </div>

        {error && (
          <p className="text-sm text-red-500 font-medium text-center rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 px-3 py-2">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={isPending}
          className="h-11 w-full text-base font-semibold shadow-md bg-gradient-to-r from-primary to-[oklch(0.5_0.22_265)] hover:shadow-lg hover:shadow-primary/20 active:scale-[0.98] transition-all cursor-pointer"
        >
          {isPending ? 'Creating account...' : 'Create account'}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
