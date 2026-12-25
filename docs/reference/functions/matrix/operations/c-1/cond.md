# cond

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/svd.ts)

**Surfaces:** package root

**Usage**

```ts
cond(matrix: DecompositionMatrixInput, pOrOptions?: CondNorm | (SVDOptions & { p?: CondNorm; })): number
```

**See Also:** [`lowRankApprox`](../l/lowRankApprox.md) · [`norm2`](../n-o/norm2.md) · [`normFro`](../n-o/normFro.md) · [`pinv`](../p-1/pinv.md) · [`singularValues`](../s-1/singularValues.md) · [`svd`](../s-2/svd.md)
<!-- END GENERATED -->

The condition number of a matrix in a requested norm.

## Details

- `cond(A)` with no second argument returns the spectral condition number `σ₁ / σₙᵢₙ` computed from the singular values.
- `p` accepts `1`, `-1`, `Infinity`, `-Infinity` (or `'inf'` / `'-inf'`), `'fro'` and `-2`. Values outside this set throw a `TypeError`.
- The reciprocal norms `p = -1` and `p = -2` return `1 / cond(A, 1)` and `σₙᵢₙ / σ₁`.
- The norms `p = 1`, `±Infinity` and `'fro'` need a square matrix: they invert `A` through its LU factors. The SVD norms `2` and `-2` accept any shape.
- A singular or numerically singular matrix gives `Infinity`; the condition number does not change when the matrix is scaled.

## Options

- `p` — the norm order: `2` (default), `-2`, `1`, `-1`, `±Infinity` (`'inf'` / `'-inf'`) or `'fro'`.
- An options object may carry `p` beside the SVD options `tolerance` and `maxIterations`.

## Examples

### Basic Examples

```ts
cond([
  [4, 2],
  [2, 3],
]); // => 3.8663587112077265
cond(
  [
    [2, 0],
    [0, 1],
  ],
  'fro'
); // => 2.5
cond(
  [
    [1, 0],
    [0, 0.2],
  ],
  1
); // => 5
```

## See Also

[`condest`](../c-2/condest.md) estimates the 1-norm condition number cheaply, and [`norm2`](../n-o/norm2.md) is the spectral norm alone.
