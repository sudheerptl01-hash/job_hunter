import type {
  AuthResponse,
  ComparisonMode,
  DashboardResponse,
  ResumeAnalysisResponse,
  TotpSetupResponse,
  TotpStatusResponse,
  UploadResumeResponse,
  UserTier
} from "@/lib/types";

const API_BASE_URL =
  process.env.BACKEND_API_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://127.0.0.1:8000/api/v1";

function authHeaders(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`
  };
}

export async function registerUser(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      full_name: input.fullName,
      email: input.email,
      password: input.password
    })
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail || "Unable to create your account.");
  }

  return payload;
}

export async function loginUser(input: {
  email: string;
  password: string;
  totpCode?: string;
}): Promise<AuthResponse | { totpRequired: true; message: string }> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email,
      password: input.password,
      totp_code: input.totpCode || null
    })
  });

  const payload = await response.json();
  if (response.ok) {
    return payload as AuthResponse;
  }

  if (
    response.status === 401 &&
    typeof payload.detail === "object" &&
    payload.detail?.code === "two_factor_required"
  ) {
    return {
      totpRequired: true,
      message: payload.detail.message || "Enter your authenticator code to continue."
    };
  }

  throw new Error(
    (typeof payload.detail === "string" ? payload.detail : payload.detail?.message) ||
      "Unable to sign you in."
  );
}

export async function fetchDashboard(accessToken: string): Promise<DashboardResponse> {
  const response = await fetch(`${API_BASE_URL}/dashboard`, {
    cache: "no-store",
    headers: authHeaders(accessToken)
  });

  if (!response.ok) {
    throw new Error("Failed to load dashboard.");
  }

  return response.json();
}

export async function fetchAnalysis(
  accessToken: string,
  analysisId: string
): Promise<ResumeAnalysisResponse> {
  const response = await fetch(`${API_BASE_URL}/resumes/analyses/${analysisId}`, {
    cache: "no-store",
    headers: authHeaders(accessToken)
  });

  if (!response.ok) {
    throw new Error("Failed to load analysis.");
  }

  return response.json();
}

export async function uploadResumeWithProgress(
  file: File,
  accessToken: string,
  onProgress: (value: number) => void
): Promise<UploadResumeResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("file", file);

    xhr.open("POST", `${API_BASE_URL}/resumes/upload`);
    xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    };

    xhr.onload = () => {
      try {
        const payload = JSON.parse(xhr.responseText) as UploadResumeResponse | { detail: string };
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(payload as UploadResumeResponse);
        } else {
          reject(new Error("detail" in payload ? payload.detail : "Upload failed."));
        }
      } catch {
        reject(new Error("Upload failed."));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(formData);
  });
}

export async function analyzeResume(input: {
  accessToken: string;
  resumeId: string;
  comparisonMode: ComparisonMode;
  jobDescription?: string;
}): Promise<ResumeAnalysisResponse> {
  const response = await fetch(`${API_BASE_URL}/resumes/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(input.accessToken)
    },
    body: JSON.stringify({
      resume_id: input.resumeId,
      comparison_mode: input.comparisonMode,
      job_description: input.jobDescription || null
    })
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail || "Analysis failed.");
  }

  return payload;
}

export async function createCheckoutSession(
  accessToken: string,
  plan: Extract<UserTier, "pro" | "premium">
): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/billing/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(accessToken)
    },
    body: JSON.stringify({ plan })
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail || "Unable to start checkout.");
  }

  return payload.checkout_url as string;
}

export async function createBillingPortal(accessToken: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/billing/portal`, {
    headers: authHeaders(accessToken)
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail || "Unable to open billing.");
  }

  return payload.portal_url as string;
}

export async function fetchTotpStatus(accessToken: string): Promise<TotpStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/totp`, {
    cache: "no-store",
    headers: authHeaders(accessToken)
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail || "Unable to load security settings.");
  }

  return payload;
}

export async function createTotpSetup(accessToken: string): Promise<TotpSetupResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/totp/setup`, {
    method: "POST",
    headers: authHeaders(accessToken)
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail || "Unable to start two-factor setup.");
  }

  return payload;
}

export async function enableTotp(accessToken: string, code: string): Promise<TotpStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/totp/enable`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(accessToken)
    },
    body: JSON.stringify({ code })
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail || "Unable to enable two-factor authentication.");
  }

  return payload;
}

export async function disableTotp(accessToken: string, code: string): Promise<TotpStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/totp/disable`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(accessToken)
    },
    body: JSON.stringify({ code })
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.detail || "Unable to disable two-factor authentication.");
  }

  return payload;
}
