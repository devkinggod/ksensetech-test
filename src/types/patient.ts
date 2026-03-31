export type RiskLevel = "low" | "medium" | "high";

export type PatientDataIssue =
  | "missing_or_invalid_blood_pressure"
  | "missing_or_invalid_temperature"
  | "missing_or_invalid_age";

export interface PatientVitals {
  bloodPressureRaw: string | null;
  temperatureRaw: string | number | null;
}

export interface NormalizedPatient {
  id: string;
  name: string | null;
  ageRaw: string | number | null;
  vitals: PatientVitals;
}

export interface ScoredPatient extends NormalizedPatient {
  parsed: {
    systolic: number | null;
    diastolic: number | null;
    temperature: number | null;
    age: number | null;
  };
  scores: {
    bloodPressure: number;
    temperature: number;
    age: number;
    total: number;
    level: RiskLevel;
  };
  flags: {
    fever: boolean;
    dataIssues: PatientDataIssue[];
  };
}

