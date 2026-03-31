import { NextResponse } from "next/server";
import { getAssessmentApiConfig, submitAssessment } from "@/lib/api-client";

export const dynamic = "force-dynamic";

type SubmissionPayload = {
  high_risk_patients: string[];
  fever_patients: string[];
  data_quality_issues: string[];
};

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string");
}

export async function POST(req: Request) {
  const startedAt = Date.now();
  try {
    const body: unknown = await req.json();

    if (
      !isRecord(body) ||
      !isStringArray(body.high_risk_patients) ||
      !isStringArray(body.fever_patients) ||
      !isStringArray(body.data_quality_issues)
    ) {
      return NextResponse.json({ ok: false, error: "Invalid payload" }, { status: 400 });
    }

    const payload: SubmissionPayload = {
      high_risk_patients: body.high_risk_patients,
      fever_patients: body.fever_patients,
      data_quality_issues: body.data_quality_issues,
    };

    const config = getAssessmentApiConfig();
    const upstream = await submitAssessment({ payload, config, maxAttempts: 5 });

    return NextResponse.json({ ok: true, upstream, meta: { durationMs: Date.now() - startedAt } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { ok: false, error: message, meta: { durationMs: Date.now() - startedAt } },
      { status: 500 },
    );
  }
}

