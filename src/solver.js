import { validateModel } from "./model.js?v=0.2.2-dev.1";
import { interval, overlaps } from "./time.js?v=0.2.2-dev.1";
import { solveTimed } from "./timed-solver.js?v=0.2.2-dev.1";
import { assignmentFlow, eligible, format, score } from "./flow.js?v=0.2.2-dev.1";

function reach(graph, start, reverse = false) {
  const seen = new Set([start]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    for (const item of graph[queue[head]]) {
      const edge = reverse ? graph[item.to][item.reverse] : item;
      if (!edge.capacity || seen.has(item.to)) continue;
      seen.add(item.to);
      queue.push(item.to);
    }
  }
  return seen;
}

// An added unit helps iff it joins a reachable position to a route to
// the sink, possibly by moving other assignments along reverse edges.
function singleEdits(input, selected, net, reachable) {
  const toSink = reach(net.graph, net.sink, true);
  const options = [];
  for (const person of input.people) {
    const node = net.personNodes.get(person.id);
    if (toSink.has(node)) {
      for (const { id } of input.blocks) {
        if (!person.availability.includes(id)
            && selected.some((p) => p.blockId === id && person.roles.includes(p.roleId)))
          options.push({ personId: person.id, blockId: id });
      }
    }
    if (reachable.has(node) && person.maxAssignments < 16)
      options.push({ personId: person.id, blockId: null });
  }
  return options;
}

function explainShortage(input, selected, state) {
  const positionIds = selected.map((position) => position.id);
  const candidatePeople = input.people.filter((person) =>
    selected.some((position) => eligible(person, position)),
  );
  const personIds = candidatePeople.map((person) => person.id);
  const limits = [];
  let capacity = 0;
  for (const person of candidatePeople) {
    let freeSlots = 0;
    limits.push({
      kind: "person-total",
      personId: person.id,
      maximum: person.maxAssignments,
      lockedUsed: state.loads.get(person.id),
      remaining: person.maxAssignments - state.loads.get(person.id),
    });
    for (const block of input.blocks) {
      if (
        !selected.some(
          (position) =>
            position.blockId === block.id && eligible(person, position),
        )
      )
        continue;
      const lockedUsed = state.blocks.has(`${person.id}\0${block.id}`) ? 1 : 0;
      freeSlots += 1 - lockedUsed;
      limits.push({
        kind: "person-block",
        personId: person.id,
        blockId: block.id,
        maximum: 1,
        lockedUsed,
        remaining: 1 - lockedUsed,
      });
    }
    // For this residual subset each person fills either every reachable
    // free slot or their remaining total cap. Both are upper bounds.
    capacity += Math.min(freeSlots, person.maxAssignments - state.loads.get(person.id));
  }
  return {
    positionIds,
    personIds,
    demand: selected.length,
    capacity,
    deficit: selected.length - capacity,
    limits,
  };
}

function solveV1(input, includeOptions) {
  const { assigned, net, open, state } = assignmentFlow(input);
  const result = format(input, assigned, score(input, assigned));
  if (includeOptions) result.options = [];
  if (!result.unfilled.length) return result;
  const reachable = reach(net.graph, 0);
  const selected = open.filter((p) => reachable.has(net.positionNodes.get(p.id)));
  result.shortage = explainShortage(input, selected, state);
  if (result.shortage.deficit !== result.unfilled.length)
    throw new Error("internal error: shortage bound and assignment disagree");
  if (includeOptions) result.options = singleEdits(input, selected, net, reachable);
  return result;
}

export function solve(input, options = {}) {
  validateModel(input);
  if (input.format === "muster/v1") return solveV1(input, options.singleEdits);
  // Validate all blocks above, but an unused interval must not split a
  // conflict group or force timed search on otherwise disjoint positions.
  const used = new Set(input.positions.map((p) => p.blockId));
  const blocks = new Map(input.blocks
    .filter((block) => used.has(block.id))
    .map((block) => [block.id, interval(block.startAt, block.endAt)]));
  const times = [...blocks.values()];
  if (times.every((first, i) => times.slice(i + 1).every((other) => !overlaps(first, other)))) {
    const { assigned } = assignmentFlow(input);
    return format(input, assigned, score(input, assigned), true);
  }
  return solveTimed(input, blocks, options);
}
