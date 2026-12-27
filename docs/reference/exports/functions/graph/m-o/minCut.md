# minCut

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/optimization.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
minCut(capacityInput: NativeMatrixInput<number[][]>, source: number, sink: number): MinCutResult
```

**See Also:** [`astar`](../a-b/astar.md) · [`hungarian`](../h/hungarian.md) · [`maxFlow`](maxFlow.md)
<!-- END GENERATED -->

Minimum `s`-`t` cut, through the max-flow min-cut theorem.

## Details

- Runs [`maxFlow`](maxFlow.md), then collects the vertices reachable from the source in the residual graph as the source side `S`.
- Returns `{ value, partition: [S, T] }`.
- The capacity matrix is read as directed, and `0` or a negative entry means no edge.
- The cut value equals the maximum flow.

## Examples

### Basic Examples

```ts
const cap = [
  [0, 3, 2, 0],
  [0, 0, 1, 2],
  [0, 0, 0, 3],
  [0, 0, 0, 0],
];
minCut(cap, 0, 3).value; // => 5
```

## See Also

[`maxFlow`](maxFlow.md), [`findEdgeCut`](../f-1/findEdgeCut.md), [`findGraphPartition`](../f-1/findGraphPartition.md).
