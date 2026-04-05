import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";

import { SecuritySettingsCard } from "@/components/auth/security-settings-card";
import { PlanActionButton } from "@/components/billing/plan-action-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { authOptions } from "@/lib/auth";
import { fetchDashboard } from "@/lib/api";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) {
    redirect("/sign-in?callbackUrl=/dashboard");
  }

  const dashboard = await fetchDashboard(session.accessToken);

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-14">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardContent className="space-y-6">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-primary">
                Welcome back, {dashboard.user.full_name.split(" ")[0]}
              </p>
              <h1 className="mt-4 text-4xl font-semibold leading-tight">
                Keep improving the resume that gets you more interviews.
              </h1>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-[26px] border border-border bg-white/60 p-5">
                <p className="text-sm text-muted-foreground">Analyses used</p>
                <p className="mt-2 text-4xl font-semibold">{dashboard.usage.analyses_used}</p>
              </div>
              <div className="rounded-[26px] border border-border bg-white/60 p-5">
                <p className="text-sm text-muted-foreground">Remaining</p>
                <p className="mt-2 text-4xl font-semibold">
                  {dashboard.usage.analyses_remaining ?? "∞"}
                </p>
              </div>
              <div className="rounded-[26px] border border-border bg-white/60 p-5">
                <p className="text-sm text-muted-foreground">Current plan</p>
                <p className="mt-2 text-4xl font-semibold capitalize">{dashboard.user.tier}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <Link href="/upload">
                <Button size="lg">Analyze Another Resume</Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="outline">
                  See plans
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-5">
            <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
              Momentum builder
            </p>
            <div className="rounded-[28px] border border-border bg-gradient-to-br from-primary/10 via-white to-accent/10 p-6">
              <p className="text-2xl font-semibold">Know exactly what recruiters want.</p>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                {dashboard.upgrade_message ||
                  "Use market insights and targeted role matching to tighten your resume before you apply."}
              </p>
            </div>
            <PlanActionButton
              accessToken={session.accessToken}
              currentTier={dashboard.user.tier}
              targetPlan="pro"
              cta={dashboard.user.tier === "free" ? "Unlock Unlimited Analyses" : "Manage Billing"}
            />
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardContent>
            <div className="flex items-center gap-3">
              <Clock3 className="h-5 w-5 text-primary" />
              <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
                Recent insights
              </p>
            </div>
            <div className="mt-5 space-y-4">
              {dashboard.recent_analyses.length ? (
                dashboard.recent_analyses.map((analysis) => (
                  <Link
                    key={analysis.analysis_id}
                    href={`/analysis/${analysis.analysis_id}`}
                    className="block rounded-[26px] border border-border bg-white/60 p-5 transition hover:-translate-y-0.5 hover:bg-white"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold">{analysis.reference_label}</p>
                        <p className="mt-2 text-sm text-muted-foreground">
                          {analysis.comparison_mode === "market"
                            ? "Compared with the market"
                            : "Compared with a job description"}
                        </p>
                      </div>
                      <div className="rounded-full bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
                        {analysis.resume_score}
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="rounded-[26px] border border-dashed border-border bg-white/55 p-6 text-sm text-muted-foreground">
                  Your first analysis will appear here.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
                Why users upgrade
              </p>
              <ArrowUpRight className="h-5 w-5 text-primary" />
            </div>
            <ul className="space-y-3 text-sm leading-7 text-muted-foreground">
              <li>Unlimited analyses for every iteration before you apply.</li>
              <li>Targeted job matching so you stop guessing what each role needs.</li>
              <li>A premium flow designed to turn insight into action fast.</li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <SecuritySettingsCard accessToken={session.accessToken} />
      </div>
    </div>
  );
}
