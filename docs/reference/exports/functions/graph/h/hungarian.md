# hungarian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/optimization.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hungarian(costInput: NativeMatrixInput<number[][]>, opts?: HungarianOptions): HungarianResult
```

**See Also:** [`astar`](../a-b/astar.md) · [`maxFlow`](../m-o/maxFlow.md) · [`minCut`](../m-o/minCut.md)
<!-- END GENERATED -->

Optimal assignment by the Kuhn–Munkres algorithm.

## Details

- Works on a square or rectangular cost matrix and matches `scipy.optimize.linear_sum_assignment`.
- When there are more rows than columns, an unmatched row receives `-1` in `assignment`.
- `{ maximize: true }` finds the largest total, and an `Infinity` entry forbids a pair.
- Returns `{ assignment, cost }`; a `NaN` entry or no allowed complete assignment throws `RangeError`.

## Examples

### Basic Examples

```ts
const r = hungarian([
  [4, 1, 3],
  [2, 0, 5],
  [3, 2, 2],
]);
r.assignment; // => [1,0,2]
r.cost; // => 5
```

## See Also

[`linearSumAssignment`](../j-l/linearSumAssignment.md), [`matchPairs`](../m-o/matchPairs.md), [`maximumBipartiteMatching`](../m-o/maximumBipartiteMatching.md).
