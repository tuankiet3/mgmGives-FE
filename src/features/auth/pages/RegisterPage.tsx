import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Circle } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { AuthLayout, VerifyEmailSent } from '@/features/auth/components/';
import { Button, Input, Label } from '@/shared/components/ui/';
import { type RegisterInput, registerSchema } from '@/shared/utils/validate';

// export const Route = createFileRoute("/register")({
//     head: () => ({ meta: [{ title: "Create account · mgmGives" }] }),
//     component: RegisterPage,
// });

export default function RegisterPage() {
  // const navigate = useNavigate();
  const [isRegistered, setIsRegistered] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: {
      fullName: '',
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
  const onSubmit = (data: RegisterInput) => {
    setRegisteredEmail(data.email);
    setIsRegistered(true);
  };

  if (isRegistered) {
    return (
      <VerifyEmailSent
        email={registeredEmail}
        onResend={() => alert('Verification email resent!')}
        onBack={() => setIsRegistered(false)}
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
              {/* length */}
              <li
                className={`flex items-center gap-1.5 font-medium transition-colors duration-200 ${hasMinLength ? 'text-green-600' : 'text-muted-foreground'}`}
              >
                {hasMinLength ? (
                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-muted-foreground/30 shrink-0" />
                )}
                At least 8 characters
              </li>

              {/* uppercase */}
              <li
                className={`flex items-center gap-1.5 font-medium transition-colors duration-200 ${hasUppercase ? 'text-green-600' : 'text-muted-foreground'}`}
              >
                {hasUppercase ? (
                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-muted-foreground/30 shrink-0" />
                )}
                One uppercase letter
              </li>

              {/* number */}
              <li
                className={`flex items-center gap-1.5 font-medium transition-colors duration-200 ${hasNumber ? 'text-green-600' : 'text-muted-foreground'}`}
              >
                {hasNumber ? (
                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-muted-foreground/30 shrink-0" />
                )}
                One number
              </li>

              {/* special character */}
              <li
                className={`flex items-center gap-1.5 font-medium transition-colors duration-200 ${hasSpecialChar ? 'text-green-600' : 'text-muted-foreground'}`}
              >
                {hasSpecialChar ? (
                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-muted-foreground/30 shrink-0" />
                )}
                One special character
              </li>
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

        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-11 w-full text-base font-semibold shadow-md bg-gradient-to-r from-primary to-[oklch(0.5_0.22_265)] hover:shadow-lg hover:shadow-primary/20 active:scale-[0.98] transition-all cursor-pointer"
        >
          {isSubmitting ? 'Creating account...' : 'Create account'}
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
