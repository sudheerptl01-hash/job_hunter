import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { AICoach } from "@/components/analysis/ai-coach";
import { MarketMatchList } from "@/components/analysis/market-match-list";
import { ScoreCard } from "@/components/analysis/score-card";
import { SkillGapCard } from "@/components/analysis/skill-gap-card";
import { SuggestionsPanel } from "@/components/analysis/suggestions-panel";
import { Card, CardContent } from "@/components/ui/card";
import { authOptions } from "@/lib/auth";
import { fetchAnalysis } from "@/lib/api";

export default async function AnalysisPage({
  params
}: {
  params: { analysisId: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) {
    redirect(`/sign-in?callbackUrl=/analysis/${params.analysisId}`);
  }

  const analysis = await fetchAnalysis(session.accessToken, params.analysisId);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-14">
      {analysis.reused_insights ? (
        <div className="rounded-3xl border border-primary/20 bg-primary/10 px-5 py-4 text-sm text-primary">
          We’ve already analyzed this resume — showing your latest insights.
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <ScoreCard score={analysis.resume_score} />
        <Card>
          <CardContent className="space-y-4">
            <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
              What this means
            </p>
            <h1 className="text-3xl font-semibold">
              {analysis.comparison_mode === "market"
                ? "Here’s how your resume stacks up against the market."
                : "Here’s how your resume compares with the role you want."}
            </h1>
            <p className="font-serif text-xl leading-8 text-muted-foreground">
              {analysis.comparison_summary}
            </p>
            <div className="rounded-[28px] border border-border bg-white/60 p-5 text-sm leading-7 text-foreground">
              <span className="font-semibold">Recruiter takeaway:</span> {analysis.resume_highlights}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SkillGapCard title="Skills detected" items={analysis.extracted_skills} />
        <SkillGapCard title="What to add next" items={analysis.missing_skills} tone="warning" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SuggestionsPanel title="What’s working" items={analysis.strengths} />
        <SuggestionsPanel title="How to improve faster" items={analysis.suggestions} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <MarketMatchList matches={analysis.role_matches} />
        <AICoach analysis={analysis} />
      </div>
    </div>
  );
}
