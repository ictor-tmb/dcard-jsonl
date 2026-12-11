import test from "node:test";
import assert from "node:assert/strict";

import { addLine, coverage, createStats, topLabels } from "../src/stats.ts";

function statsFrom(lines: string[], label = "rtype") {
  const stats = createStats(label);
  for (const line of lines) {
    addLine(stats, line);
  }
  return stats;
}

test("counts rows and label values", () => {
  const stats = statsFrom([
    '{"rtype":"A","ttl":300}',
    '{"rtype":"AAAA","ttl":600}',
    '{"rtype":"A","ttl":60}',
  ]);
  assert.equal(stats.rows, 3);
  assert.equal(stats.labels.get("A"), 2);
  assert.equal(stats.labels.get("AAAA"), 1);
});

test("invalid lines are counted and skipped", () => {
  const stats = statsFrom(['{"rtype":"A"}', "not json", "[1,2,3]", '{"rtype":"MX"}']);
  assert.equal(stats.rows, 2);
  assert.equal(stats.invalid, 2);
});

test("blank lines are counted separately", () => {
  const stats = statsFrom(["", "   ", '{"rtype":"A"}']);
  assert.equal(stats.blanks, 2);
  assert.equal(stats.rows, 1);
});

test("missing label values are grouped", () => {
  const stats = statsFrom(['{"ttl":300}', '{"rtype":null}']);
  assert.equal(stats.labels.get("(missing)"), 2);
});

test("coverage reports percentages", () => {
  const stats = statsFrom(['{"rtype":"A","ttl":300}', '{"rtype":"A"}']);
  assert.equal(coverage(stats, "rtype"), 100);
  assert.equal(coverage(stats, "ttl"), 50);
  assert.equal(coverage(stats, "absent"), 0);
});

test("top labels sort by count then name", () => {
  const stats = statsFrom([
    '{"rtype":"A"}',
    '{"rtype":"MX"}',
    '{"rtype":"MX"}',
    '{"rtype":"A"}',
    '{"rtype":"TXT"}',
  ]);
  assert.deepEqual(topLabels(stats, 2), [
    ["A", 2],
    ["MX", 2],
  ]);
});

test("empty input keeps every counter at zero", () => {
  const stats = statsFrom([]);
  assert.equal(stats.rows, 0);
  assert.equal(stats.invalid, 0);
  assert.equal(stats.labels.size, 0);
  assert.equal(coverage(stats, "rtype"), 0);
});
