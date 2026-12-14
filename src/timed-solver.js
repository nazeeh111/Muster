// Exact interval search with a flow relaxation. All times are parsed UTC instants.
import { overlaps } from "./time.js?v=0.2.2-dev.1";
import { assignmentFlow, assignmentKey, eligible, format, score } from "./flow.js?v=0.2.2-dev.1";

const compare = (a, b) => {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
};

// Assign blocks in earliest-finish order. Every block in a group contains
// the instant just before its first block ends. Cross-group overlaps are
// still possible and are checked on every proposed assignment.
function conflictGroups(blocks) {
  const groups = new Map();
  let end = -Infinity;
  for (const [id, b] of [...blocks].sort((a, b) => a[1].end - b[1].end)) {
    if (b.start >= end) end = b.end;
    groups.set(id, end);
  }
  return groups;
}

function firstConflict(input, blocks, assigned) {
  const positions = input.positions.filter((p) => assigned.has(p.id));
  for (let i = 0; i < positions.length; i++) {
    const a = positions[i];
    for (let j = i + 1; j < positions.length; j++) {
      const b = positions[j];
      if (assigned.get(a.id) === assigned.get(b.id)
          && overlaps(blocks.get(a.blockId), blocks.get(b.blockId)))
        return [a, b, assigned.get(a.id)];
    }
  }
  return null;
}

function staticOverlapDeficit(input, blocks) {
  // At any instant each eligible person can fill at most one active position.
  // Union size is optimistic when qualifications are restrictive, hence safe.
  let deficit = 0;
  for (const instant of new Set([...blocks.values()].map((b) => b.start))) {
    const active = input.positions.filter((p) => {
      const b = blocks.get(p.blockId);
      return b.start <= instant && instant < b.end;
    });
    const candidates = new Set();
    for (const p of active) for (const who of input.people)
      if (eligible(who, p))
        candidates.add(who.id);
    deficit = Math.max(deficit, active.length - candidates.size);
  }
  return Math.max(0, deficit);
}

function idealSquaredLoads(assignmentCount, peopleCount) {
  if (!peopleCount) return 0;
  const q = Math.floor(assignmentCount / peopleCount);
  const r = assignmentCount % peopleCount;
  return r * (q + 1) ** 2 + (peopleCount - r) * q ** 2;
}

function staticReferenceChangeFloor(input, blocks) {
  const referenced = input.positions.filter((p) => p.previousPersonId != null);
  let retainable = 0;
  for (const who of input.people) {
    const options = referenced.filter((p) => p.previousPersonId === who.id
      && who.roles.includes(p.roleId) && who.availability.includes(p.blockId))
      .sort((a, b) => blocks.get(a.blockId).end - blocks.get(b.blockId).end);
    let lastEnd = -Infinity;
    let count = 0;
    for (const p of options) {
      const interval = blocks.get(p.blockId);
      if (interval.start < lastEnd) continue;
      lastEnd = interval.end;
      count++;
      if (count === who.maxAssignments) break;
    }
    retainable += Math.min(count, who.maxAssignments);
  }
  return referenced.length - retainable;
}

function greedyIncumbent(input, blocks) {
  const assigned = new Map(input.positions.filter((p) => p.lockedPersonId != null)
    .map((p) => [p.id, p.lockedPersonId]));
  const loads = new Map(input.people.map((p) => [p.id, 0]));
  for (const who of assigned.values()) loads.set(who, loads.get(who) + 1);
  const open = input.positions.filter((p) => p.lockedPersonId == null)
    .map((p, index) => ({ p, index, options: input.people.filter((who) => eligible(who, p)) }))
    .sort((a, b) => a.options.length - b.options.length || a.index - b.index);
  for (const { p, options } of open) {
    const ordered = [...options].sort((a, b) =>
      Number(b.id === p.previousPersonId) - Number(a.id === p.previousPersonId)
      || loads.get(a.id) - loads.get(b.id));
    for (const who of ordered) {
      if (loads.get(who.id) >= who.maxAssignments) continue;
      const conflict = input.positions.some((other) => assigned.get(other.id) === who.id
        && overlaps(blocks.get(p.blockId), blocks.get(other.blockId)));
      if (conflict) continue;
      assigned.set(p.id, who.id);
      loads.set(who.id, loads.get(who.id) + 1);
      break;
    }
  }
  return assigned;
}

export function solveTimed(input, blocks, { budgetMs = 6500, now = () => performance.now() } = {}) {
  const start = now();
  const groups = conflictGroups(blocks);
  const globalUncoveredLower = staticOverlapDeficit(input, blocks);
  const globalChangesLower = staticReferenceChangeFloor(input, blocks);
  let best = greedyIncumbent(input, blocks);
  let bestTuple = score(input, best);
  let timedOut = false;
  const seen = new Set();
  const visit = (forbidden) => {
    if (timedOut) return;
    if (now() - start >= budgetMs) { timedOut = true; return; }
    const signature = [...forbidden].sort().join("|");
    if (seen.has(signature)) return;
    seen.add(signature);
    const { assigned: proposal } = assignmentFlow(input, groups, forbidden);
    const relaxedTuple = score(input, proposal);
    const lowerUncovered = Math.max(relaxedTuple[0], globalUncoveredLower);
    const lowerChanges = lowerUncovered === relaxedTuple[0]
      ? Math.max(relaxedTuple[1], globalChangesLower) : globalChangesLower;
    const lowerSquared = lowerUncovered === relaxedTuple[0]
      && lowerChanges === relaxedTuple[1]
      ? relaxedTuple[2]
      : idealSquaredLoads(input.positions.length - lowerUncovered, input.people.length);
    const lower = [lowerUncovered, lowerChanges, lowerSquared];
    if (compare(lower, bestTuple) >= 0) return;
    const conflict = firstConflict(input, blocks, proposal);
    if (!conflict) {
      best = proposal;
      bestTuple = relaxedTuple;
      return;
    }
    const [a, b, who] = conflict;
    for (const position of [a, b]) {
      if (position.lockedPersonId != null) continue;
      const child = new Set(forbidden);
      child.add(assignmentKey(position.id, who));
      visit(child);
      if (timedOut) break;
    }
  };
  visit(new Set());
  return format(input, best, bestTuple, !timedOut);
}
