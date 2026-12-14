# How Muster explains an impossible rota

The community-pantry example has two driver positions in different blocks. Ada is eligible and available for both, but has a total limit of one. Cy used to cover Saturday and has cancelled that block. A per-position check says each driver position can be assigned to Ada; the joint schedule still needs one more assignment than the available capacity permits.

## The named-block graph (`muster/v1`)

Each unit of flow is an assignment. Edges connect:

```text
source → position → (person, block) → person → sink
          cap 1           cap 1       remaining total capacity
```

A position connects to a person/block only if the person has its role and availability. The middle capacity prevents a person filling simultaneous positions. The final capacity prevents exceeding the person's whole-rota limit. Valid locks are assigned first and consume both capacities. Invalid locks are input errors, not soft preferences.

`network` in [flow.js](../src/flow.js) creates this graph. `minCostMaxFlow` augments until no more positions can be filled. Prior-preserving assignment edges receive a reward larger than any possible difference in squared loads. Unit edges to the sink have successive costs `2k−1`, whose sum is a square. Together these implement the stated lexicographic objective without trading coverage for fairness.

The initial network is layered and acyclic, so initial shortest distances can be computed in node order. Later augmentations use reduced-cost Dijkstra with node potentials, including reverse edges that allow earlier choices to be rearranged. A greedy “first eligible person” algorithm cannot make these repairs reliably.

## The named-block explanation

The [residual graph](https://courses.csail.mit.edu/6.854/21/Notes/n07-flow_computation.html) contains forward edges with spare capacity and reverse edges for assignments we can displace. Starting at the source, mark every reachable position. This set contains every unfilled position and can include filled positions that compete for the same capacity.

For each person, take the smaller of their remaining total cap after locks and their number of eligible, unlocked blocks in this set. Summing those values gives an upper bound. It is exact here. If the person's node is reachable, all their remaining capacity is used, since reaching the sink would contradict maximality. Reverse edges bring all their unlocked assignments into the set. Otherwise every reachable eligible unlocked block is full, since spare capacity would make that person reachable. Its assignment also lies in the set by a reverse edge. The solver checks that the resulting deficit equals the number of unfilled positions. The set need not have minimum size.

### Which single change helps?

A second traversal marks nodes with a path **to** the sink. The [named-block solver](../src/solver.js) can now identify all useful edits without re-solving the rota for each candidate.

- Adding an unavailable block creates a new person/block node leading to that person with capacity one. An extra assignment is possible exactly when an eligible position in that block is reachable from the source and the person can reach the sink.
- Raising a cap by one adds a unit edge from the person to the sink. It helps exactly when the person is reachable from the source and their cap is below 16.

Each edit can add at most one unit of flow. The two old parts of any new augmenting path must meet the new edge. Conversely the two reachable regions cannot intersect in an already optimal flow, so joining them gives an augmenting path. This proves the gain in coverage even if reaching the sink requires rearranging assignments. The preview then solves just the selected variant with the original priorities to find the actual moves and reference cost.

Use `solve(model, { singleEdits: true })` in a module that imports the [solver](../src/solver.js). Each element in the returned `options` array has a `personId` and a `blockId`. A null block means a one-assignment cap increase. The optional field is absent on ordinary solves and all timed solves. No preview changes saved data. Only **Save confirmed change** updates availability or the limit. A new input revision invalidates the preview.

## Timed blocks (`muster/v2`)

Timed projects keep the same positions, role eligibility, block availability, locks and three ordered objectives. Every block has explicit-offset start and end timestamps; positions in a block inherit that interval. The validator checks real dates and positive duration. A person cannot hold two positions whose half-open intervals overlap, even when the block IDs differ. Adjacent intervals do not conflict. Availability for one block is not inferred from another.

The named-block graph alone cannot enforce arbitrary overlaps. When all timed blocks are disjoint, that graph remains valid. Otherwise [timed search](../src/timed-solver.js) orders blocks referenced by positions (including locked positions) by increasing finish time. An unused block still has to validate but cannot split a conflict group. Start a group at the first finish and keep adding blocks that start strictly before that finish. Every member contains an instant immediately before that finish, so one person can take at most one position in the group. A block that starts at or after the finish begins a new group. This keeps back-to-back shifts compatible.

The shared flow solver uses one slot per person and group. Blocks in different groups can still overlap. This relaxation is optimistic, so search checks each proposed assignment against the actual intervals and branches on unresolved conflicts. It never collapses a chain of overlaps into a single shift. A returned feasible proposal is marked unproven if that limit is reached. The original residual subset explanation does not certify interval shortages. Only a proven timed result can show a whole-rota maximum coverage and deficit. It does not name a smallest bottleneck group. The browser's outer eight-second worker limit can stop the calculation without any result.

## Tradeoffs and extension points

- A v1 named block is atomic and different v1 blocks are assumed disjoint. Convert deliberately to v2 to model overlapping clock intervals; every v2 block needs both endpoints. Travel and rest still are not modeled.
- Sum of squared loads is transparent and is minimized when the search proves the optimum. It does not measure hours, preferences or historic workload.
- Imported reference assignments may now be unavailable; that is the repair use case. Locks, by contrast, must be valid now.
- `validateModel` is shared by the app and worker. It rejects unknown fields, out-of-range sizes, invalid references and conflicting locks before computing.
- The UI stores only valid input changes. Results are not reused after edits. The worker is replaceable without giving it DOM access or network capabilities.

To add a supported constraint, first identify whether either solver can enforce it without changing the declared objective. Check small cases against exhaustive enumeration before claiming an exact result. If a rule cannot be represented and verified, state it as a model limit instead of silently approximating it.

## Existing work

- [Google OR-Tools employee scheduling](https://developers.google.com/optimization/scheduling/employee_scheduling) demonstrates general coverage and balancing.
- [Timefold manual intervention](https://docs.timefold.ai/employee-shift-scheduling/latest/manual-intervention) supports pinned assignments.
- [Timefold assignability analysis](https://docs.timefold.ai/employee-shift-scheduling/latest/user-guide/assignability-analysis) explains per-shift assignment restrictions and what-if changes. Muster does not claim those products lack collective diagnostics.

No code from these projects is incorporated into this implementation.
