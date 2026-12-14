export const assignmentKey = (positionId, personId) => `${positionId}\0${personId}`;

function edge(graph, from, to, capacity, cost = 0) {
  const forward = { to, reverse: graph[to].length, capacity, cost };
  const backward = {
    to: from,
    reverse: graph[from].length,
    capacity: 0,
    cost: -cost,
  };
  graph[from].push(forward);
  graph[to].push(backward);
  return forward;
}

function lockedState(input, slot) {
  const loads = new Map(input.people.map((person) => [person.id, 0]));
  const blocks = new Set();
  for (const position of input.positions) {
    if (position.lockedPersonId == null) continue;
    loads.set(position.lockedPersonId, loads.get(position.lockedPersonId) + 1);
    blocks.add(slot(position.lockedPersonId, position.blockId));
  }
  return { loads, blocks };
}

export function eligible(person, position) {
  return (
    person.roles.includes(position.roleId) &&
    person.availability.includes(position.blockId)
  );
}

// Pair nodes enforce one assignment per person in any group of mutually
// conflicting blocks. Each named block is a group of one.
function network(input, selectedPositions, state, slot, forbidden) {
  const allowed = (person, position) => eligible(person, position)
    && !forbidden?.has(assignmentKey(position.id, person.id));
  const pairKeys = [];
  const pairSet = new Set();
  for (const position of selectedPositions) {
    for (const person of input.people) {
      if (!allowed(person, position)) continue;
      const key = slot(person.id, position.blockId);
      if (!pairSet.has(key)) {
        pairSet.add(key);
        pairKeys.push(key);
      }
    }
  }
  const positionNodes = new Map(
    selectedPositions.map((position, i) => [position.id, i + 1]),
  );
  const pairNodes = new Map(
    pairKeys.map((key, i) => [key, selectedPositions.length + i + 1]),
  );
  const personNodes = new Map(
    input.people.map((person, i) => [
      person.id,
      selectedPositions.length + pairKeys.length + i + 1,
    ]),
  );
  const sink =
    1 + selectedPositions.length + pairKeys.length + input.people.length;
  const graph = Array.from({ length: sink + 1 }, () => []);
  const assignmentEdges = new Map();
  const big = input.positions.length ** 2 + 1;
  for (const position of selectedPositions) {
    const from = positionNodes.get(position.id);
    edge(graph, 0, from, 1);
    for (const person of input.people) {
      if (!allowed(person, position)) continue;
      const key = slot(person.id, position.blockId);
      const reward =
        position.previousPersonId === person.id ? -big : 0;
      const candidate = edge(graph, from, pairNodes.get(key), 1, reward);
      assignmentEdges.set(assignmentKey(position.id, person.id), candidate);
    }
  }
  for (const key of pairKeys) {
    const [personId] = key.split("\0");
    edge(
      graph,
      pairNodes.get(key),
      personNodes.get(personId),
      state.blocks.has(key) ? 0 : 1,
    );
  }
  for (const person of input.people) {
    const prior = state.loads.get(person.id);
    for (let k = 1; k <= person.maxAssignments - prior; k++) {
      const newLoad = prior + k;
      edge(
        graph,
        personNodes.get(person.id),
        sink,
        1,
        2 * newLoad - 1,
      );
    }
  }
  return { graph, sink, positionNodes, personNodes, assignmentEdges };
}

function initialPotential(graph) {
  const dist = Array(graph.length).fill(Infinity);
  dist[0] = 0;
  // The initial forward network is layered and acyclic; later residual
  // networks are handled by reduced-cost Dijkstra.
  for (let u = 0; u < graph.length; u++) {
    if (dist[u] === Infinity) continue;
    for (const item of graph[u]) {
      if (item.capacity > 0)
        dist[item.to] = Math.min(dist[item.to], dist[u] + item.cost);
    }
  }
  return dist.map((value) => (value === Infinity ? 0 : value));
}

function push(heap, item) {
  let i = heap.length;
  heap.push(item);
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent][0] <= item[0]) break;
    heap[i] = heap[parent];
    i = parent;
  }
  heap[i] = item;
}

function pop(heap) {
  const result = heap[0];
  const tail = heap.pop();
  if (!heap.length) return result;
  let i = 0;
  while (true) {
    const left = 2 * i + 1;
    if (left >= heap.length) break;
    const right = left + 1;
    const child =
      right < heap.length && heap[right][0] < heap[left][0] ? right : left;
    if (heap[child][0] >= tail[0]) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = tail;
  return result;
}

function minCostMaxFlow(net) {
  const { graph, sink } = net;
  const potential = initialPotential(graph);
  while (true) {
    const dist = Array(graph.length).fill(Infinity);
    const previous = Array(graph.length).fill(null);
    const heap = [];
    dist[0] = 0;
    push(heap, [0, 0]);
    while (heap.length) {
      const [current, u] = pop(heap);
      if (current !== dist[u]) continue;
      for (const [index, item] of graph[u].entries()) {
        if (!item.capacity) continue;
        const next = current + item.cost + potential[u] - potential[item.to];
        if (next >= dist[item.to]) continue;
        dist[item.to] = next;
        previous[item.to] = [u, index];
        push(heap, [next, item.to]);
      }
    }
    if (previous[sink] === null) break;
    for (let i = 0; i < graph.length; i++)
      if (dist[i] < Infinity) potential[i] += dist[i];
    for (let v = sink; v !== 0; ) {
      const [u, index] = previous[v];
      const item = graph[u][index];
      item.capacity -= 1;
      graph[v][item.reverse].capacity += 1;
      v = u;
    }
  }
}


export function assignmentFlow(input, groups, forbidden) {
  const slot = (person, block) => `${person}\0${groups?.get(block) ?? block}`;
  const state = lockedState(input, slot);
  const open = input.positions.filter((p) => p.lockedPersonId == null);
  const net = network(input, open, state, slot, forbidden);
  minCostMaxFlow(net);
  const assigned = new Map(
    input.positions
      .filter((position) => position.lockedPersonId != null)
      .map((position) => [position.id, position.lockedPersonId]),
  );
  for (const position of open) {
    for (const person of input.people) {
      if (
        net.assignmentEdges.get(assignmentKey(position.id, person.id))?.capacity === 0
      ) {
        assigned.set(position.id, person.id);
        break;
      }
    }
  }
  return { assigned, open, net, state };
}

export function score(input, assigned) {
  const loads = new Map(input.people.map((p) => [p.id, 0]));
  for (const who of assigned.values()) loads.set(who, loads.get(who) + 1);
  return [
    input.positions.length - assigned.size,
    input.positions.filter((p) => p.previousPersonId != null
      && assigned.get(p.id) !== p.previousPersonId).length,
    [...loads.values()].reduce((sum, n) => sum + n * n, 0),
  ];
}

export function format(input, assigned, tuple, optimal) {
  const assignments = input.positions.filter((p) => assigned.has(p.id))
    .map((p) => ({ positionId: p.id, personId: assigned.get(p.id) }));
  const loads = input.people.map((person) => ({
    personId: person.id,
    count: assignments.filter((assignment) => assignment.personId === person.id).length,
  }));
  const changes = input.positions
    .filter((p) => (p.previousPersonId ?? null) !== (assigned.get(p.id) ?? null))
    .map((p) => ({ positionId: p.id, before: p.previousPersonId ?? null,
      after: assigned.get(p.id) ?? null }));
  const shortage = optimal && tuple[0] > 0 ? {
    scope: "all-positions",
    positionIds: input.positions.map((p) => p.id),
    demand: input.positions.length,
    capacity: input.positions.length - tuple[0],
    deficit: tuple[0],
  } : null;
  return {
    ...(optimal === undefined ? {} : { optimal }),
    assignments,
    unfilled: input.positions.filter((p) => !assigned.has(p.id)).map((p) => p.id),
    loads,
    changes,
    objective: { uncovered: tuple[0], changes: tuple[1], squaredLoads: tuple[2] },
    shortage,
  };
}
