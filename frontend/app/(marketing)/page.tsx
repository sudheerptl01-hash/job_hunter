import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, Target } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    title: "Instant Resume Analysis",
    description: "See what’s helping you and what recruiters are likely to skip over.",
    icon: Sparkles
  },
  {
    title: "Job Match Score",
    description: "Know how closely your resume aligns with the roles you want most.",
    icon: Target
  },
  {
    title: "Skill Gap Insights",
    description: "Spot the missing skills and signals before you send another application.",
    icon: ShieldCheck
  },
  {
    title: "Smart Suggestions",
    description: "Get practical improvements that increase your interview chances fast.",
    icon: CheckCircle2
  }
];

export default function LandingPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 pb-16 pt-14">
      <section className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
        <div className="space-y-6">
          <Badge>AI resume review for modern job seekers</Badge>
          <div className="max-w-3xl space-y-5">
            <h1 className="animate-rise text-6xl font-semibold leading-[0.95] tracking-tight md:text-7xl">
              Get More Interviews with an AI-Optimized Resume
            </h1>
            <p className="max-w-2xl font-serif text-xl leading-8 text-muted-foreground">
              Upload your resume and instantly see what top companies are looking for — and what you&apos;re missing.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/sign-up">
              <Button size="lg">
                Analyze My Resume
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button size="lg" variant="outline">
                See Pricing
              </Button>
            </Link>
          </div>
          <div className="grid gap-3 text-sm text-muted-foreground md:grid-cols-2">
            <div className="rounded-full bg-white/70 px-4 py-3">Used by job seekers from top companies</div>
            <div className="rounded-full bg-white/70 px-4 py-3">AI trained on real hiring patterns</div>
          </div>
        </div>

        <Card className="glass-grid overflow-hidden">
          <CardContent className="space-y-6">
            <div className="rounded-[28px] border border-white/70 bg-white/75 p-6">
              <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">Resume score</p>
              <p className="mt-3 text-5xl font-semibold">84 / 100</p>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                Strong backend experience, clear product impact, and a few missing signals that top employers expect.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[28px] border border-border bg-white/70 p-5">
                <p className="text-sm font-semibold">What stands out</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["Leadership", "Python", "FastAPI", "Product impact"].map((skill) => (
                    <span key={skill} className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-[28px] border border-border bg-white/70 p-5">
                <p className="text-sm font-semibold">What to improve</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["Systems design", "Metrics", "Cloud depth"].map((skill) => (
                    <span key={skill} className="rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 md:grid-cols-4">
        {features.map((feature, index) => (
          <Card key={feature.title} className="animate-rise" style={{ animationDelay: `${index * 100}ms` }}>
            <CardContent className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <feature.icon className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-semibold">{feature.title}</h2>
              <p className="text-sm leading-7 text-muted-foreground">{feature.description}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardContent className="space-y-4">
            <Badge variant="accent">Built for conversion</Badge>
            <h2 className="text-3xl font-semibold">Instant value first. Upgrade pressure later.</h2>
            <p className="text-sm leading-7 text-muted-foreground">
              The product gets users to value in one flow: upload, score, insight, improvement. Upgrade prompts only appear after that value is obvious.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {[
              "Free: 3 analyses",
              "Pro: Unlimited + job matching",
              "Premium: Auto-apply coming soon"
            ].map((item) => (
              <div key={item} className="rounded-[26px] border border-border bg-white/60 p-5 text-sm">
                {item}
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
