import crypto from "crypto";
import type { NormalizedPatient } from "@/types/patient";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function asStringOrNull(value: unknown): string | null {
  if (typeof value === "string") return value.trim() === "" ? null : value;
  return null;
}

function asStringNumberOrNull(value: unknown): string | number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") return value.trim() === "" ? null : value;
  return null;
}

function stableIdFromPayload(payload: unknown): string {
  try {
    const json = JSON.stringify(payload);
    const digest = crypto.createHash("sha1").update(json).digest("hex").slice(0, 12);
    return `anon_${digest}`;
  } catch {
    const digest = crypto
      .createHash("sha1")
      .update(String(payload))
      .digest("hex")
      .slice(0, 12);
    return `anon_${digest}`;
  }
}

export function normalizePatient(input: unknown): NormalizedPatient {
  const obj: UnknownRecord = isRecord(input) ? input : { value: input };

  const id =
    asStringOrNull(obj.id) ??
    asStringOrNull(obj.patient_id) ??
    asStringOrNull(obj.patientId) ??
    asStringOrNull(obj.uuid) ??
    stableIdFromPayload(obj);

  const name =
    asStringOrNull(obj.name) ??
    asStringOrNull(obj.full_name) ??
    asStringOrNull(obj.fullName) ??
    null;

  const ageRaw =
    asStringNumberOrNull(obj.age) ??
    asStringNumberOrNull(obj.patient_age) ??
    asStringNumberOrNull(obj.patientAge) ??
    null;

  const bloodPressureRaw =
    asStringOrNull(obj.blood_pressure) ??
    asStringOrNull(obj.bloodPressure) ??
    asStringOrNull(obj.bp) ??
    null;

  const temperatureRaw =
    asStringNumberOrNull(obj.temperature) ??
    asStringNumberOrNull(obj.temp) ??
    asStringNumberOrNull(obj.body_temperature) ??
    null;

  return {
    id,
    name,
    ageRaw,
    vitals: {
      bloodPressureRaw,
      temperatureRaw,
    },
  };
}

export function normalizePatients(inputs: unknown): NormalizedPatient[] {
  if (!Array.isArray(inputs)) return [];
  return inputs.map(normalizePatient);
}

