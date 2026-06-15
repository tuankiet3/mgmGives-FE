import { CheckCircle2, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';

import { Button, Input, Label } from '@/shared/components/ui/';

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = (event: { preventDefault(): void }) => {
    event.preventDefault();
    if (!z.email().safeParse(email).success) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError('');
    setIsSent(true);
  };

  if (isSent) {
    return (
      <div className="w-full rounded-2xl border border-green-200 bg-green-50 p-8 text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border-4 border-green-500 text-green-600">
          <CheckCircle2 className="h-7 w-7" />
        </div>

        <h2 className="mb-3 text-2xl font-bold text-foreground">Check your inbox</h2>

        <p className="mb-7 text-muted-foreground">
          We sent a reset link to <span className="font-semibold text-foreground">{email}</span>.
          The link expires in 1 hour.
        </p>

        <Button
          type="button"
          variant="outline"
          className="h-12 w-full text-base font-semibold"
          asChild
        >
          <Link to="/login">← Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form className="w-full space-y-4 text-left" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="email" required>
          Corporate email
        </Label>

        <Input
          id="email"
          type="email"
          className="h-11"
          placeholder="bao.nguyen@mgm-tp.com"
          startAdornment={<Mail />}
          error={!!emailError}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (emailError) setEmailError('');
          }}
          required
        />
        {emailError && <p className="text-xs text-red-500 font-medium">{emailError}</p>}
      </div>

      <Button
        type="submit"
        className="h-11 w-full cursor-pointer bg-gradient-to-r from-primary to-[oklch(0.5_0.22_265)] text-base font-semibold shadow-md transition-all hover:shadow-lg hover:shadow-primary/20 active:scale-[0.98]"
      >
        Send reset link
      </Button>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
