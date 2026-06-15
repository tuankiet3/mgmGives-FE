import { Check, CheckCircle2, Circle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { Button, Input, Label } from '@/shared/components/ui/';

export function ResetPasswordForm() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [isReset, setIsReset] = useState(false);

  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecialChar = /[^A-Za-z0-9]/.test(password);

  const handleSubmit = (event: { preventDefault(): void }) => {
    event.preventDefault();
    if (!hasMinLength || !hasUppercase || !hasNumber || !hasSpecialChar) {
      setPasswordError('Please satisfy all password requirements below.');
      return;
    }
    setPasswordError('');
    if (password !== confirmPassword) {
      setConfirmError('Confirm password does not match your password');
      return;
    }
    setConfirmError('');
    setIsReset(true);
  };

  if (isReset) {
    return (
      <div className="w-full rounded-2xl border border-green-200 bg-green-50 p-8 text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border-4 border-green-500 text-green-600">
          <CheckCircle2 className="h-7 w-7" />
        </div>

        <h2 className="mb-3 text-2xl font-bold text-foreground">Password updated</h2>

        <p className="mb-7 text-muted-foreground">
          Your password has been reset successfully. You can now sign in with your new password.
        </p>

        <Button
          type="button"
          className="h-12 w-full text-base font-semibold bg-gradient-to-r from-primary to-[oklch(0.5_0.22_265)] shadow-md transition-all hover:shadow-lg hover:shadow-primary/20 active:scale-[0.98]"
          asChild
        >
          <Link to="/login">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form className="w-full space-y-4 text-left" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="password" required>
          New password
        </Label>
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
          error={!!passwordError}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (passwordError) setPasswordError('');
          }}
          required
        />
        {passwordError && <p className="text-xs text-red-500 font-medium">{passwordError}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword" required>
          Confirm new password
        </Label>
        <Input
          id="confirmPassword"
          type="password"
          className="h-11"
          placeholder="••••••••"
          error={!!confirmError}
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            if (confirmError) setConfirmError('');
          }}
          required
        />
        {confirmError && <p className="text-xs text-red-500 font-medium">{confirmError}</p>}
      </div>

      <Button
        type="submit"
        className="h-11 w-full cursor-pointer bg-gradient-to-r from-primary to-[oklch(0.5_0.22_265)] text-base font-semibold shadow-md transition-all hover:shadow-lg hover:shadow-primary/20 active:scale-[0.98]"
      >
        Set new password
      </Button>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
