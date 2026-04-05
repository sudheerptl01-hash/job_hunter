import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOllama } from "ollama-ai-provider";
import { streamText } from "ai";

import type { ResumeAnalysisResponse } from "@/lib/types";

export const runtime = "nodejs";

function resolveOllamaBaseUrl() {
  const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434";
  return baseUrl.endsWith("/api") ? baseUrl : `${baseUrl.replace(/\/$/, "")}/api`;
}

function resolveModel() {
  const provider = process.env.AI_PROVIDER ?? "ollama";

  if (provider === "openai") {
    const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
    return openai(process.env.OPENAI_CHAT_MODEL ?? "gpt-4o-mini");
  }

  if (provider === "anthropic") {
    const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    return anthropic(process.env.ANTHROPIC_CHAT_MODEL ?? "claude-3-5-sonnet-latest");
  }

  if (provider === "google") {
    const google = createGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? process.env.GOOGLE_API_KEY
    });
    return google(process.env.GOOGLE_CHAT_MODEL ?? "gemini-2.5-flash");
  }

  const ollama = createOllama({
    baseURL: resolveOllamaBaseUrl()
  });
  return ollama(process.env.OLLAMA_CHAT_MODEL ?? "llama3.1:8b");
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    prompt?: string;
    analysis: ResumeAnalysisResponse;
  };

  const result = streamText({
    model: resolveModel(),
    system:
      "You are an expert resume coach. Give concise, practical rewrite guidance that improves interview conversion. Focus on bullets, evidence, positioning, and missing keywords.",
    prompt: `
Question: ${body.prompt || "How can I improve this resume?"}

Analysis context:
${JSON.stringify(body.analysis, null, 2)}
    `
  });

  return result.toDataStreamResponse();
}
