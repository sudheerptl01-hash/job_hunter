"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createBillingPortal, createCheckoutSession } from "@/lib/api";
import type { UserTier } from "@/lib/types";

export function PlanActionButton({
  accessToken,
  currentTier,
  targetPlan,
  cta,
  comingSoon = false
}: {
  accessToken?: string;
  currentTier?: UserTier;
  targetPlan: UserTier;
  cta: string;
  comingSoon?: boolean;
}) {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (targetPlan === "free") {
      window.location.href = accessToken ? "/upload" : "/sign-up";
      return;
    }
    if (!accessToken) {
      window.location.href = "/sign-up";
      return;
    }
    if (comingSoon) {
      return;
    }

    setLoading(true);
    try {
      const url =
        currentTier === targetPlan
          ? await createBillingPortal(accessToken)
          : await createCheckoutSession(accessToken, targetPlan as "pro" | "premium");
      window.location.href = url;
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to open billing.");
      setLoading(false);
    }
  }

  return (
    <Button
      size="lg"
      variant={targetPlan === "pro" ? "default" : "outline"}
      onClick={handleClick}
      disabled={loading || comingSoon}
      className="w-full"
    >
      {comingSoon ? "Coming Soon" : loading ? "Opening..." : cta}
    </Button>
  );
}
