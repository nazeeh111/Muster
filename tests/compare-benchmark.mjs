// Run independently of the unit suite. Timings are observations, never gates.
import assert from "node:assert/strict";
import { solve } from "../src/solver.js";

const list = (length, make) => Array.from({ length }, (_, i) => make(i));
const blocks = list(16, (i) => ({ id: "b" + i, label: "Block " + i }));
const schedule = {
  title: "Coverage test", format: "muster/v1", blocks,
  roles: [{ id: "r", label: "Staff" }],
  positions: list(64, (i) => ({
    id: "s" + i, label: "Shift " + i, blockId: blocks[i % 16].id, roleId: "r",
  })),
  people: list(32, (i) => ({
    id: "p" + i, name: "Volunteer " + i, maxAssignments: i === 0 ? 1 : 2, roles: ["r"],
    availability: blocks.filter((_, j) => j !== i % 16).map((b) => b.id),
  })),
};
const current = solve(schedule);
assert.equal(current.assignments.length, 63);
const residual = () => solve(schedule, { singleEdits: true }).options;

function reoptimizeEachEdit() {
  const found = [];
  for (const [i, person] of schedule.people.entries()) {
    for (const blockId of [...blocks.map((b) => b.id), null]) {
      if (person.availability.includes(blockId)) continue;
      const edited = structuredClone(schedule);
      if (blockId === null) edited.people[i].maxAssignments++;
      else edited.people[i].availability.push(blockId);
      if (solve(edited).assignments.length > current.assignments.length)
        found.push({ personId: person.id, blockId });
    }
  }
  return found;
}

const expected = schedule.people.map((p) => ({ personId: p.id, blockId: null }));
function measure(runs, method) {
  const samples = list(runs, () => {
    const start = performance.now();
    const found = method();
    const elapsed = performance.now() - start;
    assert.deepEqual(found, expected);
    return elapsed;
  }).sort((a, b) => a - b);
  return { runs, min: samples[0], median: samples[Math.floor(runs / 2)], max: samples.at(-1) };
}

console.log(JSON.stringify({
  node: process.version, platform: process.platform, arch: process.arch,
  candidates: 64, useful: expected.length, units: "ms",
  oneSolveWithResidualScan: measure(13, residual),
  cloneAndResolveEveryEdit: measure(3, reoptimizeEachEdit),
}, null, 2));
