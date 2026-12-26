# trace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
trace(Array)
trace(SparseMatrix)
trace(DenseMatrix)
trace(any)
```

**See Also:** [`count`](../a-c/count.md) · [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromColumns`](../m-r/matrixFromColumns.md) · [`matrixFromFunction`](../m-r/matrixFromFunction.md) · [`matrixFromRows`](../m-r/matrixFromRows.md)
<!-- END GENERATED -->

Trace of a square matrix: the sum of its diagonal.

## Details

- `trace(A)` adds the diagonal entries of a square matrix and returns a scalar. With `BigNumber` entries, the sum uses `BigNumber` arithmetic.

## Examples

### Basic Examples

```ts
trace([
  [1, 2],
  [3, 4],
]); // => 5
```

### Properties and Relations

Transposing a square matrix preserves its diagonal and hence its trace.

```ts
const A = [
  [1, 5],
  [3, 2],
];
trace(transpose(A)) === trace(A); // => true
```

## See Also

[`diag`](../d-h/diag.md) extracts the diagonal as a vector. For a triangular matrix, [`det`](../d-h/det.md) gives the product of the diagonal entries.
