"use client";

import { useState, useTransition } from "react";
import { signIn } from "next-auth/react";
import { Mail, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

interface LoginFormProps {
  googleEnabled: boolean;
  error?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    "That email is already associated with another sign-in method.",
  Verification: "Your sign-in link has expired or was already used.",
  Default: "Unable to sign in. Please try again.",
};

export function LoginForm({ googleEnabled, error }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(
    error ? ERROR_MESSAGES[error] ?? ERROR_MESSAGES.Default : null
  );
  const [isEmailPending, startEmailTransition] = useTransition();
  const [isGooglePending, startGoogleTransition] = useTransition();

  function handleEmailSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setFormError("Please enter a valid email address.");
      return;
    }

    startEmailTransition(async () => {
      try {
        await signIn("resend", {
          email: trimmed,
          callbackUrl: "/dashboard",
        });
      } catch {
        setFormError("Could not send the sign-in link. Please try again.");
      }
    });
  }

  function handleGoogleSignIn() {
    setFormError(null);
    startGoogleTransition(async () => {
      await signIn("google", { callbackUrl: "/dashboard" });
    });
  }

  return (
    <div className="space-y-5">
      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleEmailSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="alex@studio.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isEmailPending || isGooglePending}
          />
        </div>
        <Button
          type="submit"
          className="w-full"
          disabled={isEmailPending || isGooglePending}
        >
          {isEmailPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Mail className="h-4 w-4" />
          )}
          Continue with Email
        </Button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <Separator />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">or</span>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={handleGoogleSignIn}
        disabled={!googleEnabled || isEmailPending || isGooglePending}
      >
        {isGooglePending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
        )}
        Continue with Google
      </Button>

      {!googleEnabled && (
        <p className="text-center text-xs text-muted-foreground">
          Set <code>AUTH_GOOGLE_ID</code> and <code>AUTH_GOOGLE_SECRET</code> in{" "}
          <code>.env</code> to enable Google sign-in.
        </p>
      )}
    </div>
  );
}
