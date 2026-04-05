"use client";

import { useState } from "react";
import { useCompletion } from "@ai-sdk/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { ResumeAnalysisResponse } from "@/lib/types";

export function AICoach({ analysis }: { analysis: ResumeAnalysisResponse }) {
  const [question, setQuestion] = useState(
    "How should I rewrite this resume to increase my interview chances?"
  );
  const { completion, complete, isLoading } = useCompletion({
    api: "/api/coach"
  });

  return (
    <Card>
      <CardContent>
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
              AI Coach
            </p>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Uses the Vercel AI SDK with Ollama to turn the analysis into a sharper rewrite plan.
            </p>
          </div>
          <div className="flex flex-col gap-3 md:flex-row">
            <Input value={question} onChange={(event) => setQuestion(event.target.value)} />
            <Button
              onClick={() => complete(question, { body: { analysis } })}
              disabled={isLoading}
            >
              {isLoading ? "Generating..." : "Ask Coach"}
            </Button>
          </div>
          <div className="min-h-32 rounded-3xl border border-border bg-white/60 p-4 text-sm leading-7 text-foreground">
            {completion || "Your streamed rewrite guidance will appear here."}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

