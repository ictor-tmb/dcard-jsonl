import type { DatasetStats } from "./stats.ts";
import { coverage, topLabels } from "./stats.ts";

export interface CardOptions {
  title: string;
  input: string;
  limit: number;
}

function percent(value: number): string {
  return `${value.toFixed(1)}%`;
}

function share(count: number, total: number): number {
  return total === 0 ? 0 : (count / total) * 100;
}

export function renderCard(stats: DatasetStats, options: CardOptions): string {
  const lines: string[] = [];
  lines.push(`# ${options.title}`, "");
  lines.push(`Input file: \`${options.input}\``, "");

  lines.push("## Summary", "");
  lines.push(`- Records: ${stats.rows}`);
  lines.push(`- Invalid lines: ${stats.invalid}`);
  lines.push(`- Blank lines: ${stats.blanks}`);
  lines.push(`- Label field: \`${stats.labelField}\``);
  lines.push(`- Distinct labels: ${stats.labels.size}`);
  lines.push("");

  lines.push("## Label distribution", "");
  lines.push("| Label | Count | Share |");
  lines.push("| --- | ---: | ---: |");
  const labels = topLabels(stats, options.limit);
  if (labels.length === 0) {
    lines.push("| (no labels) | 0 | 0.0% |");
  }
  for (const [label, count] of labels) {
    lines.push(`| ${label} | ${count} | ${percent(share(count, stats.rows))} |`);
  }
  lines.push("");

  lines.push("## Field coverage", "");
  lines.push("| Field | Present | Coverage |");
  lines.push("| --- | ---: | ---: |");
  const fields = [...stats.fields.keys()].sort((a, b) => coverage(stats, b) - coverage(stats, a));
  for (const field of fields.slice(0, options.limit)) {
    lines.push(`| ${field} | ${stats.fields.get(field) ?? 0} | ${percent(coverage(stats, field))} |`);
  }
  lines.push("");

  lines.push("## Data quality notes", "");
  const notes: string[] = [];
  if (stats.invalid > 0) {
    notes.push(`- ${stats.invalid} line(s) could not be parsed as JSON objects.`);
  }
  if (stats.blanks > 0) {
    notes.push(`- ${stats.blanks} blank line(s) were skipped.`);
  }
  const missing = stats.labels.get("(missing)") ?? 0;
  if (missing > 0) {
    notes.push(`- ${missing} record(s) had no value for \`${stats.labelField}\`.`);
  }
  if (notes.length === 0) {
    notes.push("- No parsing issues detected.");
  }
  lines.push(...notes, "");
  return lines.join("\n");
}
