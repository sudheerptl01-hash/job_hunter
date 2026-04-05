export type UserTier = "free" | "pro" | "premium";
export type ComparisonMode = "market" | "job_description";

export interface UserSummary {
  id: string;
  email: string;
  full_name: string;
  tier: UserTier;
}

export interface UsageSummary {
  analyses_used: number;
  analyses_limit: number | null;
  analyses_remaining: number | null;
  period: string;
  upgrade_required: boolean;
}

export interface UploadResumeResponse {
  resume_id: string;
  filename: string;
  page_count: number;
  cached: boolean;
  resume_highlights: string;
  latest_analysis_id: string | null;
  usage: UsageSummary;
}

export interface RoleMatch {
  title: string;
  score: number;
  rationale: string;
  top_skills: string[];
}

export interface ResumeAnalysisResponse {
  analysis_id: string;
  resume_id: string;
  comparison_mode: ComparisonMode;
  reference_label: string;
  resume_highlights: string;
  comparison_summary: string;
  extracted_skills: string[];
  strengths: string[];
  missing_skills: string[];
  suggestions: string[];
  resume_score: number;
  role_matches: RoleMatch[];
  created_at: string;
  reused_insights: boolean;
  usage: UsageSummary;
}

export interface RecentAnalysis {
  analysis_id: string;
  reference_label: string;
  comparison_mode: ComparisonMode;
  resume_score: number;
  created_at: string;
}

export interface PricingPlan {
  name: "Free" | "Pro" | "Premium";
  price: string;
  cta: string;
  highlighted: boolean;
  coming_soon: boolean;
  description: string;
  features: string[];
}

export interface DashboardResponse {
  user: UserSummary;
  usage: UsageSummary;
  recent_analyses: RecentAnalysis[];
  plans: PricingPlan[];
  upgrade_message: string | null;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserSummary;
}

export interface TotpStatusResponse {
  enabled: boolean;
  pending_setup: boolean;
}

export interface TotpSetupResponse {
  enabled: boolean;
  manual_entry_key: string;
  provisioning_uri: string;
}
