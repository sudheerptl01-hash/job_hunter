"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { analyzeResume, uploadResumeWithProgress } from "@/lib/api";
import type { UploadResumeResponse, UserTier } from "@/lib/types";

export function ResumeUploader({
  accessToken,
  userTier
}: {
  accessToken: string;
  userTier: UserTier;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [compareWithJobDescription, setCompareWithJobDescription] = useState(false);
  const [jobDescription, setJobDescription] = useState("");
  const [progress, setProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<UploadResumeResponse | null>(null);
  const [status, setStatus] = useState("Upload your resume to see what recruiters want.");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const upgradeHint = useMemo(() => {
    if (!uploadResult || userTier !== "free") return null;
    if (uploadResult.usage.analyses_remaining === 0) {
      return "Unlock unlimited analyses to keep improving your resume without hitting a limit.";
    }
    if (uploadResult.usage.analyses_remaining === 1) {
      return "You have one free analysis left this month.";
    }
    return null;
  }, [uploadResult, userTier]);

  async function handleSubmit() {
    if (!file) {
      setError("Choose a PDF resume first.");
      return;
    }

    if (compareWithJobDescription && jobDescription.trim().length < 50) {
      setError("Paste a job description so we can compare your resume with the role.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setStatus("Reviewing your resume...");
    setProgress(0);

    try {
      const upload = await uploadResumeWithProgress(file, accessToken, setProgress);
      setUploadResult(upload);
      setStatus(
        upload.latest_analysis_id
          ? "We’ve already analyzed this resume — showing your latest insights."
          : "Scoring your resume against recruiter expectations..."
      );

      const analysis = await analyzeResume({
        accessToken,
        resumeId: upload.resume_id,
        comparisonMode: compareWithJobDescription ? "job_description" : "market",
        jobDescription: compareWithJobDescription ? jobDescription : undefined
      });

      setStatus(
        analysis.reused_insights
          ? "We’ve already analyzed this resume — showing your latest insights."
          : "Your analysis is ready."
      );
      router.push(`/analysis/${analysis.analysis_id}`);
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <Card className="animate-rise">
        <CardContent className="space-y-6">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-primary">Instant review</p>
            <h1 className="mt-4 max-w-lg text-4xl font-semibold leading-tight">
              Get clear feedback on what’s helping or hurting your interview chances.
            </h1>
          </div>

          <label
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              const droppedFile = event.dataTransfer.files?.[0];
              if (droppedFile) {
                setFile(droppedFile);
              }
            }}
            className={`group flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-[32px] border border-dashed px-6 text-center transition ${
              isDragging
                ? "border-primary bg-white/85"
                : "border-border bg-white/55 hover:border-primary hover:bg-white/75"
            }`}
          >
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
              <FileUp className="h-8 w-8" />
            </div>
            <p className="mt-5 text-lg font-semibold">
              {file ? file.name : "Drag and drop your PDF resume"}
            </p>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Upload once and get a recruiter-style review in moments.
            </p>
          </label>

          <div className="rounded-[28px] border border-border bg-white/65 p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Comparison Mode</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Compare with the market or target a specific job description.
                </p>
              </div>
              <Switch
                checked={compareWithJobDescription}
                onCheckedChange={setCompareWithJobDescription}
              />
            </div>

            {compareWithJobDescription ? (
              <div className="mt-4">
                <Textarea
                  placeholder="Paste the job description here..."
                  value={jobDescription}
                  onChange={(event) => setJobDescription(event.target.value)}
                />
              </div>
            ) : null}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{status}</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>

          {error ? (
            <div className="rounded-3xl border border-accent/20 bg-accent/10 px-4 py-3 text-sm text-accent">
              {error}
            </div>
          ) : null}

          <Button size="lg" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Analyzing..." : "Analyze My Resume"}
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card className="animate-rise [animation-delay:120ms]">
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/10 text-accent">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold">What stands out</p>
                <p className="text-sm text-muted-foreground">
                  A quick snapshot appears here before your full results load.
                </p>
              </div>
            </div>
            <p className="rounded-[26px] border border-border bg-white/60 p-4 text-sm leading-7 text-foreground">
              {uploadResult?.resume_highlights ||
                "Upload your resume to instantly see the strongest signals recruiters are likely to notice first."}
            </p>
          </CardContent>
        </Card>

        <Card className="animate-rise [animation-delay:220ms]">
          <CardContent className="space-y-4">
            <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
              Upgrade when it matters
            </p>
            <div className="rounded-[26px] border border-border bg-gradient-to-br from-primary/10 to-white p-5">
              <p className="text-lg font-semibold">Free includes 3 analyses. Pro unlocks unlimited feedback.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Move faster when every application counts.
              </p>
            </div>
            {upgradeHint ? (
              <div className="rounded-[26px] border border-accent/20 bg-accent/10 px-4 py-4 text-sm text-accent">
                {upgradeHint}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
