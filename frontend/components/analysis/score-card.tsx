import { ArrowUpRight } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

export function ScoreCard({ score }: { score: number }) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="flex items-center justify-between gap-6">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
            Resume Score
          </p>
          <p className="mt-3 text-6xl font-semibold leading-none">{score}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            Benchmark confidence score based on relevance, positioning, and evidence.
          </p>
        </div>
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary">
          <ArrowUpRight className="h-8 w-8" />
        </div>
      </CardContent>
    </Card>
  );
}

