"use client";

import { useEffect, useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  createTotpSetup,
  disableTotp,
  enableTotp,
  fetchTotpStatus
} from "@/lib/api";
import type { TotpSetupResponse, TotpStatusResponse } from "@/lib/types";

export function SecuritySettingsCard({ accessToken }: { accessToken: string }) {
  const [status, setStatus] = useState<TotpStatusResponse | null>(null);
  const [setup, setSetup] = useState<TotpSetupResponse | null>(null);
  const [code, setCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      try {
        const response = await fetchTotpStatus(accessToken);
        if (!active) return;
        setStatus(response);
      } catch (statusError) {
        if (!active) return;
        setError(statusError instanceof Error ? statusError.message : "Unable to load account security.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadStatus();

    return () => {
      active = false;
    };
  }, [accessToken]);

  async function handleStartSetup() {
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await createTotpSetup(accessToken);
      setSetup(response);
      setStatus({ enabled: false, pending_setup: true });
      setMessage("Add this key to your authenticator app, then enter the 6-digit code below.");
    } catch (setupError) {
      setError(setupError instanceof Error ? setupError.message : "Unable to start two-factor setup.");
    } finally {
      setSaving(false);
    }
  }

  async function handleEnable() {
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await enableTotp(accessToken, code);
      setStatus(response);
      setSetup(null);
      setCode("");
      setMessage("Two-factor authentication is now active for password sign-in.");
    } catch (enableError) {
      setError(enableError instanceof Error ? enableError.message : "Unable to enable two-factor authentication.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDisable() {
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await disableTotp(accessToken, disableCode);
      setStatus(response);
      setDisableCode("");
      setMessage("Two-factor authentication has been turned off.");
    } catch (disableError) {
      setError(disableError instanceof Error ? disableError.message : "Unable to disable two-factor authentication.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-5">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">Account security</p>
          <h2 className="mt-2 text-2xl font-semibold">Protect password sign-in with an authenticator app.</h2>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            Use Google Authenticator, 1Password, Authy, or another TOTP app. Google sign-in can still be used separately.
          </p>
        </div>

        {loading ? <p className="text-sm text-muted-foreground">Loading security settings...</p> : null}
        {message ? (
          <div className="rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm text-primary">
            {message}
          </div>
        ) : null}
        {error ? (
          <div className="rounded-2xl border border-accent/20 bg-accent/10 px-4 py-3 text-sm text-accent">
            {error}
          </div>
        ) : null}

        {!loading && !status?.enabled && !status?.pending_setup ? (
          <Button onClick={handleStartSetup} disabled={saving}>
            {saving ? "Preparing..." : "Set Up Authenticator App"}
          </Button>
        ) : null}

        {setup && !status?.enabled ? (
          <div className="space-y-4 rounded-[26px] border border-border bg-white/60 p-5">
            <div>
              <p className="text-sm font-semibold">Manual setup key</p>
              <p className="mt-2 break-all font-mono text-sm">{setup.manual_entry_key}</p>
            </div>
            <div>
              <p className="text-sm font-semibold">Step 2</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Add the key to your authenticator app, then enter the current 6-digit code.
              </p>
            </div>
            <Input
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="123456"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
            <Button onClick={handleEnable} disabled={saving || code.trim().length < 6}>
              {saving ? "Verifying..." : "Enable Two-Factor Authentication"}
            </Button>
          </div>
        ) : null}

        {status?.enabled ? (
          <div className="space-y-4 rounded-[26px] border border-border bg-white/60 p-5">
            <p className="text-sm font-semibold text-primary">Two-factor authentication is enabled.</p>
            <p className="text-sm text-muted-foreground">
              Enter a fresh 6-digit authenticator code if you want to turn it off.
            </p>
            <Input
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="123456"
              value={disableCode}
              onChange={(event) => setDisableCode(event.target.value)}
            />
            <Button
              variant="outline"
              onClick={handleDisable}
              disabled={saving || disableCode.trim().length < 6}
            >
              {saving ? "Updating..." : "Disable Two-Factor Authentication"}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
