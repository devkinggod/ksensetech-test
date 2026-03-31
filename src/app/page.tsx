"use client";

import { useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  Spinner,
  Stack,
  Text,
} from "@chakra-ui/react";
import { Filters, type DashboardFilter } from "@/components/Filters";
import { PatientTable } from "@/components/PatientTable";
import type { ScoredPatient } from "@/types/patient";

type AssessmentOutput = {
  high_risk_patients: string[];
  fever_patients: string[];
  data_quality_issues: string[];
};

type RunAssessmentResponse =
  | {
      ok: true;
      meta: { pagesFetched: number; totalPatients: number; durationMs: number };
      output: AssessmentOutput;
      patients: ScoredPatient[];
    }
  | { ok: false; error: string; meta?: { durationMs?: number } };

export default function DashboardPage() {
  const [filter, setFilter] = useState<DashboardFilter>("all");
  const [fetchStatus, setFetchStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [patients, setPatients] = useState<ScoredPatient[]>([]);
  const [lastOutput, setLastOutput] = useState<AssessmentOutput | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submission, setSubmission] = useState<{ status: "success" | "error"; message: string } | null>(null);

  async function runAssessment() {
    setFetchStatus("loading");
    setError(null);
    setSubmission(null);
    try {
      const res = await fetch("/api/run-assessment", { method: "GET" });
      const json: RunAssessmentResponse = await res.json();
      if (!json.ok) throw new Error(json.error);

      setPatients(json.patients);
      setLastOutput(json.output);
      setFetchStatus("success");
    } catch (e) {
      setFetchStatus("error");
      setError(e instanceof Error ? e.message : "Unknown error");
    }
  }

  async function submit() {
    if (!lastOutput) return;
    setSubmitting(true);
    setSubmission(null);
    try {
      const res = await fetch("/api/submit-assessment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(lastOutput),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Submission failed");
      setSubmission({ status: "success", message: "Assessment submitted successfully." });
    } catch (e) {
      setSubmission({
        status: "error",
        message: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const counts = useMemo(() => {
    const all = patients.length;
    const highRisk = patients.filter((p) => p.scores.total >= 4).length;
    const fever = patients.filter((p) => p.flags.fever).length;
    const dataIssues = patients.filter((p) => p.flags.dataIssues.length > 0).length;
    return { all, highRisk, fever, dataIssues };
  }, [patients]);

  const filteredPatients = useMemo(() => {
    if (filter === "highRisk") return patients.filter((p) => p.scores.total >= 4);
    if (filter === "fever") return patients.filter((p) => p.flags.fever);
    if (filter === "dataIssues") return patients.filter((p) => p.flags.dataIssues.length > 0);
    return patients;
  }, [patients, filter]);

  return (
    <Box bg="gray.50" minH="100vh" py={10}>
      <Box maxW="1200px" mx="auto" px={{ base: 4, md: 6 }}>
        <Stack gap={6}>
          <Flex justify="space-between" align="center" gap={4} wrap="wrap">
            <Stack gap={1}>
              <Heading size="lg" color="gray.950">Healthcare API Assessment</Heading>
              <Text color="gray.600">Patient risk scoring dashboard</Text>
            </Stack>

            <Flex gap={2} wrap="wrap">
              <Button colorPalette="blue" onClick={runAssessment} loading={fetchStatus === "loading"}>
                Run Assessment
              </Button>
              <Button variant="outline" onClick={submit} loading={submitting} disabled={!lastOutput}>
                Submit
              </Button>
            </Flex>
          </Flex>

          {error ? (
            <Alert.Root status="error" rounded="md">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>Error</Alert.Title>
                <Alert.Description>{error}</Alert.Description>
              </Alert.Content>
            </Alert.Root>
          ) : null}

          {submission ? (
            <Alert.Root status={submission.status} rounded="md">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>{submission.status === "success" ? "Submitted" : "Submission error"}</Alert.Title>
                <Alert.Description>{submission.message}</Alert.Description>
              </Alert.Content>
            </Alert.Root>
          ) : null}

          <Filters active={filter} counts={counts} onChange={setFilter} />

          {fetchStatus === "loading" && patients.length === 0 ? (
            <Flex justify="center" py={12}>
              <Spinner size="xl" />
            </Flex>
          ) : (
            <PatientTable patients={filteredPatients} />
          )}
        </Stack>
      </Box>
    </Box>
  );
}
