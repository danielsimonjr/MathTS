# quadraticAssignment

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/assignment.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/assignment.ts)

**Surfaces:** functions export

**Usage**

```ts
quadraticAssignment(A: NativeMatrixInput<number[][]>, B: NativeMatrixInput<number[][]>, opts: QuadraticAssignmentOptions = {}): QuadraticAssignmentResult
```

**See Also:** [`linearSumAssignment`](../j-l/linearSumAssignment.md)
<!-- END GENERATED -->

Approximate solution of the quadratic assignment problem, that is, graph matching.

## Details

- Seeks a permutation `p` with a small `Σ A[i][j] B[p(i)][p(j)]`; `opts.maximize` seeks a large one.
- Both methods are heuristics, as in SciPy, so the result is a good permutation and not a proven optimum.
- `opts` also fixes vertex pairs and controls the search.
- Matrices that are not square, not of equal order, or not finite throw `RangeError`.

## Examples

### Basic Examples

```ts
const r = quadraticAssignment(
  [
    [0, 1, 2],
    [1, 0, 3],
    [2, 3, 0],
  ],
  [
    [0, 1, 3],
    [1, 0, 2],
    [3, 2, 0],
  ],
  { maximize: true }
);
r.colInd; // => [1,0,2]
```

## See Also

[`linearSumAssignment`](../j-l/linearSumAssignment.md), [`isomorphism`](../i-2/isomorphism.md), [`matchPairs`](../m-o/matchPairs.md).
