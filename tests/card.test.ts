import test from "node:test";
import assert from "node:assert/strict";

import { renderCard } from "../src/card.ts";
import { addLine, createStats } from "../src/stats.ts";

function sample() {
  const stats = createStats("rtype");
  addLine(stats, '{"rtype":"A","ttl":300}');
  addLine(stats, '{"rtype":"AAAA","ttl":600}');
  addLine(stats, '{"rtype":"A"}');
  addLine(stats, "broken");
  return stats;
}

test("card starts with the title heading", () => {
  const card = renderCard(sample(), { title: "DNS sample", input: "data.jsonl", limit: 10 });
  assert.ok(card.startsWith("# DNS sample\n"));
  assert.match(card, /- Records: 3/);
  assert.match(card, /- Invalid lines: 1/);
});

test("label table respects the row limit", () => {
  const stats = createStats("rtype");
  for (const label of ["A", "AAAA", "MX", "TXT"]) {
    addLine(stats, JSON.stringify({ rtype: label }));
  }
  const card = renderCard(stats, { title: "Limit", input: "data.jsonl", limit: 2 });
  assert.match(card, /\| AAAA \| 1 \|/);
  assert.equal(card.includes("| TXT |"), false);
});

test("missing label values produce a quality note", () => {
  const stats = createStats("rtype");
  addLine(stats, '{"ttl":300}');
  const card = renderCard(stats, { title: "Missing", input: "data.jsonl", limit: 5 });
  assert.match(card, /no value for `rtype`/);
});
