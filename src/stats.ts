import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

export interface DatasetStats {
  rows: number;
  invalid: number;
  blanks: number;
  labelField: string;
  fields: Map<string, number>;
  nulls: Map<string, number>;
  labels: Map<string, number>;
}

export function createStats(labelField: string): DatasetStats {
  return {
    rows: 0,
    invalid: 0,
    blanks: 0,
    labelField,
    fields: new Map<string, number>(),
    nulls: new Map<string, number>(),
    labels: new Map<string, number>(),
  };
}

function bump(map: Map<string, number>, key: string): void {
  map.set(key, (map.get(key) ?? 0) + 1);
}

export function addRecord(stats: DatasetStats, record: Record<string, unknown>): void {
  stats.rows += 1;
  for (const [key, value] of Object.entries(record)) {
    bump(stats.fields, key);
    if (value === null) {
      bump(stats.nulls, key);
    }
  }
  const raw = record[stats.labelField];
  const label = raw === undefined || raw === null ? "(missing)" : String(raw);
  bump(stats.labels, label);
}

export function addLine(stats: DatasetStats, line: string): void {
  const trimmed = line.trim();
  if (trimmed === "") {
    stats.blanks += 1;
    return;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    stats.invalid += 1;
    return;
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    stats.invalid += 1;
    return;
  }
  addRecord(stats, parsed as Record<string, unknown>);
}

export async function scanFile(path: string, labelField: string): Promise<DatasetStats> {
  const stats = createStats(labelField);
  const reader = createInterface({
    input: createReadStream(path, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });
  for await (const line of reader) {
    addLine(stats, line);
  }
  return stats;
}

export function coverage(stats: DatasetStats, field: string): number {
  if (stats.rows === 0) {
    return 0;
  }
  return ((stats.fields.get(field) ?? 0) / stats.rows) * 100;
}

export function topLabels(stats: DatasetStats, limit: number): Array<[string, number]> {
  return [...stats.labels.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);
}
