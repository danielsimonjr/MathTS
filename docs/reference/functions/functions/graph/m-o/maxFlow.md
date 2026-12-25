# maxFlow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/optimization.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
maxFlow(capacityInput: NativeMatrixInput<number[][]>, source: number, sink: number): MaxFlowResult
```

**See Also:** [`astar`](../a-b/astar.md) · [`hungarian`](../h/hungarian.md) · [`minCut`](minCut.md)
<!-- END GENERATED -->

Maximum flow from a source to a sink by the Edmonds–Karp algorithm.

## Details

- Runs Ford–Fulkerson with breadth-first shortest augmenting paths, so the run time is `O(V E^2)`.
- The capacity matrix is read as directed: an entry is the capacity of `i` → `j`, and `0` or a negative value means no edge.
- Returns `{ maxFlow, flow }`.
- [`minCut`](minCut.md) derives the minimum cut from the same computation.

## Examples

### Basic Examples

```ts
const cap = [
  [0, 3, 2, 0],
  [0, 0, 1, 2],
  [0, 0, 0, 3],
  [0, 0, 0, 0],
];
maxFlow(cap, 0, 3).maxFlow; // => 5
```

## See Also

[`minCut`](minCut.md), [`findMinimumCostFlow`](../f-1/findMinimumCostFlow.md), [`edgeCapacity`](../e/edgeCapacity.md).
