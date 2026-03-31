import { Button, Flex, Stack, Text } from "@chakra-ui/react";

export type DashboardFilter = "all" | "highRisk" | "fever" | "dataIssues";

export function Filters({
  active,
  counts,
  onChange,
}: {
  active: DashboardFilter;
  counts: { all: number; highRisk: number; fever: number; dataIssues: number };
  onChange: (next: DashboardFilter) => void;
}) {
  const items: Array<{ key: DashboardFilter; label: string; count: number }> = [
    { key: "all", label: "All", count: counts.all },
    { key: "highRisk", label: "High Risk", count: counts.highRisk },
    { key: "fever", label: "Fever Patients", count: counts.fever },
    { key: "dataIssues", label: "Data Issues", count: counts.dataIssues },
  ];

  return (
    <Flex justify="space-between" align="start" gap={4} wrap="wrap">
      <Stack gap={1}>
        <Text fontSize="sm" color="gray.600">
          Filters
        </Text>
        <Flex gap={2} wrap="wrap">
          {items.map((it) => (
            <Button
              key={it.key}
              size="sm"
              variant={active === it.key ? "solid" : "outline"}
              colorPalette={active === it.key ? "blue" : "gray"}
              onClick={() => onChange(it.key)}
            >
              {it.label} ({it.count})
            </Button>
          ))}
        </Flex>
      </Stack>
    </Flex>
  );
}

