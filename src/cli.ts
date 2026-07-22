import { writeFileSync } from "node:fs";
import { basename } from "node:path";
import { renderCard } from "./card.ts";
import { scanFile } from "./stats.ts";

export interface CliOptions {
  input: string;
  out: string;
  label: string;
  title: string;
  limit: number;
}

const USAGE = [
  "Usage: dcard <data.jsonl> [options]",
  "",
  "Options:",
  "  --out <path>     output file (default CARD.md)",
  "  --label <field>  label field (default rtype)",
  "  --title <text>   card heading (default input file name)",
  "  --limit <n>      rows per table (default 10)",
  "  -h, --help       print this message",
].join("\n");

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { input: "", out: "CARD.md", label: "rtype", title: "", limit: 10 };
  const rest: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--out" || arg === "--label" || arg === "--title" || arg === "--limit") {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new Error(`missing value for ${arg}`);
      }
      index += 1;
      if (arg === "--out") {
        options.out = value;
      } else if (arg === "--label") {
        options.label = value;
      } else if (arg === "--title") {
        options.title = value;
      } else {
        options.limit = Number.parseInt(value, 10);
      }
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown option ${arg}`);
    } else {
      rest.push(arg);
    }
  }
  if (rest.length !== 1) {
    throw new Error("expected exactly one input file");
  }
  options.input = rest[0];
  if (!Number.isInteger(options.limit) || options.limit < 1) {
    throw new Error("--limit must be a positive integer");
  }
  if (options.title === "") {
    options.title = basename(options.input);
  }
  return options;
}

export async function main(argv: string[]): Promise<number> {
  if (argv.includes("-h") || argv.includes("--help")) {
    console.log(USAGE);
    return 0;
  }
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error((error as Error).message);
    console.error(USAGE);
    return 2;
  }
  let stats;
  try {
    stats = await scanFile(options.input, options.label);
  } catch {
    console.error(`cannot read ${options.input}`);
    return 3;
  }
  const card = renderCard(stats, { title: options.title, input: options.input, limit: options.limit });
  writeFileSync(options.out, card, "utf8");
  console.log(`wrote ${options.out} (${stats.rows} records)`);
  return 0;
}

process.exitCode = await main(process.argv.slice(2));
