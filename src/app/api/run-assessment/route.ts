import { NextResponse } from "next/server";
import { fetchAllPatients, getAssessmentApiConfig } from "@/lib/api-client";
import { computeAssessment } from "@/lib/risk-score";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();

  try {
    const config = getAssessmentApiConfig();
    const { patients } = await fetchAllPatients({
      config,
      limit: 20,
      maxPages: 50,
      maxAttempts: 5,
    });

    const assessment = computeAssessment(patients);

    return NextResponse.json({
      ok: true,
      output: assessment.output,
      patients: assessment.patients,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { ok: false, error: message, meta: { durationMs: Date.now() - startedAt } },
      { status: 500 },
    );
  }
}

