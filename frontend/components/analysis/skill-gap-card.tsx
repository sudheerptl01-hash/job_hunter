import { Card, CardContent } from "@/components/ui/card";

export function SkillGapCard({
  title,
  items,
  tone = "positive"
}: {
  title: string;
  items: string[];
  tone?: "positive" | "warning";
}) {
  return (
    <Card>
      <CardContent>
        <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">{title}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {items.map((item) => (
            <span
              key={item}
              className={
                tone === "warning"
                  ? "rounded-full bg-accent/10 px-4 py-2 text-sm font-medium text-accent"
                  : "rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary"
              }
            >
              {item}
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

