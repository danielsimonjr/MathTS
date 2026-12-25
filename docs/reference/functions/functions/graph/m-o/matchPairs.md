# matchPairs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/biconnected-dominators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/biconnected-dominators.ts)

**Surfaces:** functions export

**Usage**

```ts
matchPairs(costInput: NativeMatrixInput<number[][]>, costUnmatched: number, objective: 'min' | 'max' = 'min'): MatchPairsResult
```

**See Also:** [`bcTree`](../a-b/bcTree.md) · [`biconnectedComponents`](../a-b/biconnectedComponents.md) · [`cycleBasis`](../c/cycleBasis.md) · [`dominatorTreeGraph`](../d/dominatorTreeGraph.md) · [`dominatorVertexList`](../d/dominatorVertexList.md)
<!-- END GENERATED -->

Solve a rectangular linear assignment problem with an unmatched threshold (MATLAB `matchpairs`).

## Details

- Returns `{ matches, unmatchedRows, unmatchedCols, cost }`, where `matches` holds `[row, col]` pairs.
- A pair is eligible only when `Cost[i][j] < 2 * costUnmatched` for `'min'`, or above it for `'max'`.
- A forbidden pair may be encoded as `Infinity` for `'min'` or `-Infinity` for `'max'`.
- `costUnmatched` must be a finite number, and an objective other than `'min'` or `'max'` throws `TypeError`.

## Examples

### Basic Examples

```ts
const r = matchPairs(
  [
    [1, 2],
    [2, 1],
  ],
  1
);
r.matches; // => [[0,0],[1,1]]
r.cost; // => 2
```

## See Also

[`linearSumAssignment`](../j-l/linearSumAssignment.md), [`quadraticAssignment`](../p-r/quadraticAssignment.md), [`maximumBipartiteMatching`](maximumBipartiteMatching.md).
