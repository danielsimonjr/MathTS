# rcond

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
rcond(A: LinalgMatrixInput): number
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Reciprocal condition number estimate (1-norm) of a square matrix.

## Details

- `rcond(A)` returns an estimate of `1 / cond(A)` (a nonnegative number at most 1) from the `condest` estimator; `0` marks an (numerically) singular or non-finite-but-not-NaN input, `NaN` a `NaN` entry, and an empty matrix `Infinity`.

## Options

- None.

## Examples

### Basic Examples

```ts
rcond([
  [2, 0],
  [0, 1],
]); // => 0.5
```

## See Also

[`cond1`](../c-1/cond1.md) gives the condition number itself, and [`lstsq`](../j-l/lstsq.md)-style solvers consume the cutoff.
