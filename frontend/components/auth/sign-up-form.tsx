"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { registerUser } from "@/lib/api";

export function SignUpForm({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload = await registerUser({ fullName, email, password });
      await signIn("backend-token", {
        redirect: false,
        id: payload.user.id,
        email: payload.user.email,
        name: payload.user.full_name,
        tier: payload.user.tier,
        accessToken: payload.access_token
      });
      router.push("/dashboard");
      router.refresh();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Unable to create account.");
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardContent className="space-y-6">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-primary">Create account</p>
          <h1 className="mt-3 text-3xl font-semibold">Start improving your resume in minutes.</h1>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <Input
            placeholder="Full name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            required
          />
          <Input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <Input
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {error ? (
            <div className="rounded-2xl border border-accent/20 bg-accent/10 px-4 py-3 text-sm text-accent">
              {error}
            </div>
          ) : null}
          <Button className="w-full" size="lg" disabled={loading}>
            {loading ? "Creating account..." : "Get Started Free"}
          </Button>
        </form>
        {googleEnabled ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              <span>or</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <GoogleAuthButton label="Sign Up with Google" />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
