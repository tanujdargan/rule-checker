/**
 * Reply-mode tests: each implemented reply rule fails on its bad fixture and
 * passes on its good fixture.
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { readFixture, runCli } from "./helpers.mjs";

const replyRules = ["R6", "P18", "R2", "R18", "R9", "R17", "R5", "R12", "P9", "P20"];

/**
 * Run reply mode on a fixture file.
 *
 * @param {string} name Fixture file name under fixtures/reply.
 */
function checkFixture(name) {
  return runCli(["reply", "--file", `fixtures/reply/${name}`, "--json"]);
}

for (const ruleId of replyRules) {
  test(`${ruleId} reply fixture fails on the bad example`, () => {
    const result = checkFixture(`${ruleId}-bad.json`);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    const payload = JSON.parse(result.stdout);
    assert.equal(payload.ok, false);
    assert.ok(
      payload.findings.some((finding) => finding.ruleId === ruleId),
      `expected ${ruleId} in ${result.stdout}`,
    );
  });

  test(`${ruleId} reply fixture passes on the good example`, () => {
    const result = checkFixture(`${ruleId}-good.json`);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const payload = JSON.parse(result.stdout);
    assert.equal(payload.ok, true);
  });
}

test("reply mode reads JSON from stdin", () => {
  const input = readFixture("fixtures/reply/good.json");
  const result = runCli(["reply", "--json"], { input });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("reply mode rejects invalid JSON", () => {
  const result = runCli(["reply", "--json"], { input: "{not json" });
  assert.equal(result.status, 2);
});
