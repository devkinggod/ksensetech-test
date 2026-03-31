import type { PatientDataIssue, RiskLevel, ScoredPatient } from "@/types/patient";
import type { NormalizedPatient } from "@/types/patient";

function parseNumberLike(value: string | number | null): number | null {
  if (value === null) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const cleaned = value.trim();
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parseBloodPressure(bpRaw: string | null): { systolic: number | null; diastolic: number | null } {
  if (!bpRaw) return { systolic: null, diastolic: null };
  const raw = bpRaw.trim();
  const match = raw.match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/);
  if (!match) return { systolic: null, diastolic: null };
  const systolic = Number(match[1]);
  const diastolic = Number(match[2]);
  if (!Number.isFinite(systolic) || !Number.isFinite(diastolic)) return { systolic: null, diastolic: null };
  return { systolic, diastolic };
}

export function bloodPressureScore(bpRaw: string | null): number {
  const { systolic, diastolic } = parseBloodPressure(bpRaw);
  if (systolic === null || diastolic === null) return 0;

  // Determine severity using either systolic or diastolic (use higher severity if they differ)
  const systolicSeverity =
    systolic < 120 ? 1 : systolic >= 120 && systolic <= 129 ? 2 : systolic >= 130 && systolic <= 139 ? 3 : 4;
  const diastolicSeverity = diastolic < 80 ? 1 : diastolic >= 80 && diastolic <= 89 ? 3 : 4;

  // Elevated requires both (120–129 AND <80); stage logic above approximates; we refine:
  const isElevated = systolic >= 120 && systolic <= 129 && diastolic < 80;
  const systolicBucket = systolic < 120 ? 1 : isElevated ? 2 : systolic >= 130 && systolic <= 139 ? 3 : 4;
  const diastolicBucket = diastolic < 80 ? 1 : diastolic >= 80 && diastolic <= 89 ? 3 : 4;

  return Math.max(systolicBucket, diastolicBucket, systolicSeverity, diastolicSeverity);
}

export function temperatureScore(tempRaw: string | number | null): number {
  const t = parseNumberLike(tempRaw);
  if (t === null) return 0;
  if (t <= 99.5) return 0;
  if (t >= 99.6 && t <= 100.9) return 1;
  if (t >= 101) return 2;
  return 0;
}

export function ageScore(ageRaw: string | number | null): number {
  const a = parseNumberLike(ageRaw);
  if (a === null) return 0;
  if (a > 65) return 2;
  if (a >= 0) return 1; // <40 and 40–65 are both 1 per spec
  return 0;
}

export function riskLevelFromTotal(total: number): RiskLevel {
  if (total >= 4) return "high";
  if (total >= 2) return "medium";
  return "low";
}

export function scorePatient(patient: NormalizedPatient): ScoredPatient {
  const bpParsed = parseBloodPressure(patient.vitals.bloodPressureRaw);
  const temperature = parseNumberLike(patient.vitals.temperatureRaw);
  const age = parseNumberLike(patient.ageRaw);

  const bp = bloodPressureScore(patient.vitals.bloodPressureRaw);
  const temp = temperatureScore(patient.vitals.temperatureRaw);
  const ageS = ageScore(patient.ageRaw);
  const total = bp + temp + ageS;

  const issues: PatientDataIssue[] = [];
  if (bpParsed.systolic === null || bpParsed.diastolic === null) issues.push("missing_or_invalid_blood_pressure");
  if (temperature === null) issues.push("missing_or_invalid_temperature");
  if (age === null) issues.push("missing_or_invalid_age");

  const fever = temperature !== null && temperature >= 99.6;

  return {
    ...patient,
    parsed: {
      systolic: bpParsed.systolic,
      diastolic: bpParsed.diastolic,
      temperature,
      age,
    },
    scores: {
      bloodPressure: bp,
      temperature: temp,
      age: ageS,
      total,
      level: riskLevelFromTotal(total),
    },
    flags: {
      fever,
      dataIssues: issues,
    },
  };
}

export function computeAssessment(patients: NormalizedPatient[]) {
  const scored = patients.map(scorePatient);

  const highRisk = scored.filter((p) => p.scores.total >= 4).map((p) => p.id);
  const fever = scored.filter((p) => p.flags.fever).map((p) => p.id);
  const dataIssues = scored.filter((p) => p.flags.dataIssues.length > 0).map((p) => p.id);

  return {
    patients: scored,
    output: {
      high_risk_patients: highRisk,
      fever_patients: fever,
      data_quality_issues: dataIssues,
    },
  };
}

