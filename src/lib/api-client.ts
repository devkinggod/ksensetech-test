import { normalizePatients } from "@/lib/normalize";
import { RetryableError, parseRetryAfterMs, withRetry } from "@/lib/retry";
import type { NormalizedPatient } from "@/types/patient";

const DEFAULT_BASE_URL = "https://assessment.ksensetech.com/api";

export interface ApiClientConfig {
  baseUrl?: string;
  apiKey: string;
}

export interface FetchAllPatientsResult {
  patients: NormalizedPatient[]
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function extractPatientItems(json: unknown): unknown[] {
  if (Array.isArray(json)) return json;
  if (!isRecord(json)) return [];

  const patients = json.patients;
  if (Array.isArray(patients)) return patients;

  const data = json.data;
  if (Array.isArray(data)) return data;

  return [];
}

export function getAssessmentApiConfig(): ApiClientConfig {
  return {
    baseUrl: process.env.KSENSE_API_BASE_URL ?? DEFAULT_BASE_URL,
    apiKey: process.env.KSENSE_API_KEY ?? "No API key provided",
  };
}

async function fetchJson(url: string, init: RequestInit, maxAttempts: number) {
  return withRetry(
    async () => {
      const res = await fetch(url, init);

      if (res.status === 429) {
        const retryAfter = parseRetryAfterMs(res.headers.get("retry-after"));
        throw new RetryableError("Rate limited (429)", 429, retryAfter);
      }

      if ([500, 503, 504].includes(res.status)) {
        throw new RetryableError(`Upstream error (${res.status})`, res.status);
      }

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Upstream request failed (${res.status}): ${text.slice(0, 300)}`);
      }

      try {
        return await res.json();
      } catch {
        throw new Error("Upstream returned invalid JSON");
      }
    },
    { maxAttempts, baseDelayMs: 300, maxDelayMs: 5000 },
  );
}

export async function fetchAllPatients({
  limit = 20,
  maxPages = 50,
  maxAttempts = 5,
  config,
}: {
  limit?: number;
  maxPages?: number;
  maxAttempts?: number;
  config: ApiClientConfig;
}): Promise<FetchAllPatientsResult> {
  const baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;

  const all: NormalizedPatient[] = [];
  let pagesFetched = 0;

  for (let page = 1; page <= maxPages; page++) {
    const url = `${baseUrl}/patients?page=${page}&limit=${limit}`;
    const json = await fetchJson(
      url,
      {
        method: "GET",
        headers: {
          "x-api-key": config.apiKey,
          "accept": "application/json",
        },
        cache: "no-store",
      },
      maxAttempts,
    );

    const items = extractPatientItems(json);

    const normalized = normalizePatients(items);
    all.push(...normalized);
    pagesFetched++;

    if (normalized.length === 0) break;
    if (normalized.length < limit) break;
  }

  return { patients: all };
}

export async function submitAssessment({
  payload,
  config,
  maxAttempts = 5,
}: {
  payload: {
    high_risk_patients: string[];
    fever_patients: string[];
    data_quality_issues: string[];
  };
  config: ApiClientConfig;
  maxAttempts?: number;
}) {
  const baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
  const url = `${baseUrl}/submit-assessment`;

  return fetchJson(
    url,
    {
      method: "POST",
      headers: {
        "x-api-key": config.apiKey,
        "content-type": "application/json",
        "accept": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    },
    maxAttempts,
  );
}

