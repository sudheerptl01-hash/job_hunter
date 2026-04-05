"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { loginUser } from "@/lib/api";

export function SignInForm({
  callbackUrl = "/dashboard",
  googleEnabled = false
}: {
  callbackUrl?: string;
  googleEnabled?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [helper, setHelper] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [requiresTotp, setRequiresTotp] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setHelper(null);

    try {
      const loginResult = await loginUser({
        email,
        password,
        totpCode: requiresTotp ? totpCode : undefined
      });

      if ("totpRequired" in loginResult) {
        setRequiresTotp(true);
        setHelper(loginResult.message);
        setLoading(false);
        return;
      }

      const sessionResult = await signIn("backend-token", {
        redirect: false,
        id: loginResult.user.id,
        email: loginResult.user.email,
        name: loginResult.user.full_name,
        tier: loginResult.user.tier,
        accessToken: loginResult.access_token
      });

      if (sessionResult?.error) {
        setError("We couldn’t create your session.");
        setLoading(false);
        return;
      }

      router.push(callbackUrl as never);
      router.refresh();
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "We couldn’t sign you in with those details.");
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardContent className="space-y-6">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-primary">Welcome back</p>
          <h1 className="mt-3 text-3xl font-semibold">Sign in to keep improving your resume.</h1>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <Input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {requiresTotp ? (
            <Input
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Authenticator code"
              value={totpCode}
              onChange={(event) => setTotpCode(event.target.value)}
              required
            />
          ) : null}
          {helper ? (
            <div className="rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm text-primary">
              {helper}
            </div>
          ) : null}
          {error ? (
            <div className="rounded-2xl border border-accent/20 bg-accent/10 px-4 py-3 text-sm text-accent">
              {error}
            </div>
          ) : null}
          <Button className="w-full" size="lg" disabled={loading}>
            {loading ? "Signing in..." : requiresTotp ? "Verify and Continue" : "Continue"}
          </Button>
        </form>
        {googleEnabled ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              <span>or</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <GoogleAuthButton callbackUrl={callbackUrl} />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
