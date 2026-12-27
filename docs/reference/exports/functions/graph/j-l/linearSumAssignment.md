# linearSumAssignment

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/assignment.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/assignment.ts)

**Surfaces:** functions export

**Usage**

```ts
linearSumAssignment(cost: NativeMatrixInput<number[][]>, opts: HungarianOptions = {}): LinearSumAssignmentResult
```

**See Also:** [`quadraticAssignment`](../p-r/quadraticAssignment.md)
<!-- END GENERATED -->

Linear sum assignment: match rows and columns of a cost matrix at the smallest total.

## Details

- Returns `{ rowInd, colInd, cost }`; every row of a rectangular matrix is matched when the rows are the smaller side.
- An `Infinity` entry forbids a pair, and `-Infinity` forbids one when maximizing.
- `opts.maximize` finds the largest total instead of the smallest.
- A `NaN` entry, or no complete assignment that avoids the forbidden pairs, throws `RangeError`.

## Examples

### Basic Examples

```ts
const r = linearSumAssignment([
  [4, 1, 3],
  [2, 0, 5],
]);
r.rowInd; // => [0,1]
r.colInd; // => [1,0]
r.cost; // => 3
linearSumAssignment(
  [
    [4, 1, 3],
    [2, 0, 5],
  ],
  { maximize: true }
).cost; // => 9
```

## See Also

[`hungarian`](../h/hungarian.md), [`matchPairs`](../m-o/matchPairs.md), [`minWeightFullBipartiteMatching`](../m-o/minWeightFullBipartiteMatching.md).
