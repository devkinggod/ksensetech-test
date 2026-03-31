import { Badge, Box, Table, Text } from "@chakra-ui/react";
import type { ScoredPatient } from "@/types/patient";

function badgeProps(level: ScoredPatient["scores"]["level"]) {
  if (level === "high") return { colorPalette: "red", label: "High" as const };
  if (level === "medium") return { colorPalette: "yellow", label: "Medium" as const };
  return { colorPalette: "green", label: "Low" as const };
}

export function PatientTable({ patients }: { patients: ScoredPatient[] }) {
  return (
    <Box borderWidth="1px" rounded="md" overflowX="auto" bg="white">
      <Table.Root size="sm" striped>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>ID</Table.ColumnHeader>
            <Table.ColumnHeader>Name</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Age</Table.ColumnHeader>
            <Table.ColumnHeader>Blood Pressure</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Temp (°F)</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">Total Score</Table.ColumnHeader>
            <Table.ColumnHeader>Risk</Table.ColumnHeader>
            <Table.ColumnHeader>Flags</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {patients.map((p) => {
            const b = badgeProps(p.scores.level);
            const age = p.parsed.age ?? "—";
            const temp = p.parsed.temperature ?? "—";
            const bp = p.vitals.bloodPressureRaw ?? "—";
            const flags = [
              ...(p.flags.fever ? ["Fever"] : []),
              ...(p.flags.dataIssues.length ? ["Data issue"] : []),
            ];

            return (
              <Table.Row key={p.id}>
                <Table.Cell fontFamily="mono" fontSize="xs" color="gray.700">
                  {p.id}
                </Table.Cell>
                <Table.Cell color="gray.700">{p.name ?? "—"}</Table.Cell>
                <Table.Cell color="gray.700" textAlign="end">{age}</Table.Cell>
                <Table.Cell color="gray.700">{bp}</Table.Cell>
                <Table.Cell color="gray.700" textAlign="end">{temp}</Table.Cell>
                <Table.Cell color="gray.700" textAlign="end" fontWeight="semibold">
                  {p.scores.total}
                </Table.Cell>
                <Table.Cell>
                  <Badge colorPalette={b.colorPalette}>{b.label}</Badge>
                </Table.Cell>
                <Table.Cell color="gray.700">
                  {flags.length ? (
                    <Text fontSize="sm" color="gray.700" >{flags.join(", ")}</Text>
                  ) : (
                    <Text fontSize="sm" color="gray.700">
                      —
                    </Text>
                  )}
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table.Root>
    </Box>
  );
}

