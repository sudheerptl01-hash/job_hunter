import { Card, CardContent } from "@/components/ui/card";
import type { RoleMatch } from "@/lib/types";

export function MarketMatchList({ matches }: { matches: RoleMatch[] }) {
  return (
    <Card>
      <CardContent>
        <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
          Best Matches
        </p>
        <div className="mt-4 space-y-4">
          {matches.map((match) => (
            <div
              key={`${match.title}-${match.score}`}
              className="rounded-3xl border border-border bg-white/60 p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-lg font-semibold">{match.title}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{match.rationale}</p>
                </div>
                <div className="rounded-full bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
                  {match.score}%
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {match.top_skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

