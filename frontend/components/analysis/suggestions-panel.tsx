import { CheckCircle2 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

export function SuggestionsPanel({
  title,
  items
}: {
  title: string;
  items: string[];
}) {
  return (
    <Card>
      <CardContent>
        <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">{title}</p>
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item} className="flex gap-3 text-sm leading-6 text-foreground">
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-primary" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

