import { getServerSession } from "next-auth";

import { PlanActionButton } from "@/components/billing/plan-action-button";
import { Card, CardContent } from "@/components/ui/card";
import { authOptions } from "@/lib/auth";
import { fetchDashboard } from "@/lib/api";

export default async function PricingPage() {
  const session = await getServerSession(authOptions);
  const dashboard = session?.accessToken ? await fetchDashboard(session.accessToken).catch(() => null) : null;
  const plans = dashboard?.plans ?? [
    {
      name: "Free" as const,
      price: "$0",
      cta: "Start Free",
      highlighted: false,
      coming_soon: false,
      description: "Get instant resume feedback and see where you stand.",
      features: ["3 analyses per month", "Resume score", "Skill gap insights", "Improvement tips"]
    },
    {
      name: "Pro" as const,
      price: "$19/mo",
      cta: "Unlock Unlimited Analyses",
      highlighted: true,
      coming_soon: false,
      description: "For active job seekers who want better targeting and faster iteration.",
      features: ["Unlimited analyses", "Job matching", "Saved history", "Priority suggestions"]
    },
    {
      name: "Premium" as const,
      price: "$49/mo",
      cta: "Join Premium Waitlist",
      highlighted: false,
      coming_soon: true,
      description: "For candidates who want AI-assisted job search execution.",
      features: ["Everything in Pro", "Auto-apply", "Application tracking", "Smart outreach"]
    }
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-primary">Pricing</p>
        <h1 className="mt-4 text-5xl font-semibold leading-tight">
          Start free. Upgrade when you’re ready to apply faster and smarter.
        </h1>
        <p className="mt-4 font-serif text-xl leading-8 text-muted-foreground">
          Free gets you instant value. Pro removes the ceiling. Premium turns your job search into an AI-assisted system.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <Card
            key={plan.name}
            className={plan.highlighted ? "border-primary bg-white/90" : undefined}
          >
            <CardContent className="space-y-6">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
                  {plan.name}
                </p>
                <p className="mt-3 text-5xl font-semibold">{plan.price}</p>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{plan.description}</p>
              </div>
              <ul className="space-y-3 text-sm">
                {plan.features.map((feature) => (
                  <li key={feature} className="rounded-2xl bg-secondary px-4 py-3">
                    {feature}
                  </li>
                ))}
              </ul>
              <PlanActionButton
                accessToken={session?.accessToken}
                currentTier={dashboard?.user.tier}
                targetPlan={plan.name.toLowerCase() as "free" | "pro" | "premium"}
                cta={plan.cta}
                comingSoon={plan.coming_soon}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
