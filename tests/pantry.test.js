import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { example } from "../src/example.js";
import { solve } from "../src/solver.js";
import { assignmentsCsv } from "../src/state.js";

test("the pantry comparison agrees with the recorded example and README", () => {
  const read = (name) => readFileSync(new URL("../docs/presentation/" + name, import.meta.url), "utf8");
  const pantry = example();
  assert.deepEqual(pantry, JSON.parse(read("before-project.json")));
  assert.deepEqual(solve(pantry), JSON.parse(read("before-result.json")));
  const { options } = solve(pantry, { singleEdits: true });
  assert.deepEqual(options.map(({ personId, blockId }) => {
    const trial = structuredClone(pantry);
    const who = trial.people.find((p) => p.id === personId);
    if (blockId) who.availability.push(blockId);
    else who.maxAssignments++;
    const proposal = solve(trial);
    const assigned = new Map(proposal.assignments.map((a) => [a.positionId, a.personId]));
    assert.equal(assigned.size, 5);
    assert.equal(assigned.get("welcome"), "bob");
    if (personId === "cy" && blockId === "sat") {
      assert.deepEqual(proposal, JSON.parse(read("after-result.json")));
      assert.equal(assignmentsCsv(trial, proposal), read("after-assignments.csv"));
    }
    return [personId, blockId, proposal.objective.changes, assigned.get("collection"), assigned.get("delivery")];
  }), [
    ["ada", null, 1, "ada", "ada"],
    ["cy", "fri", 2, "cy", "ada"],
    ["cy", "sat", 0, "ada", "cy"],
  ]);
});
