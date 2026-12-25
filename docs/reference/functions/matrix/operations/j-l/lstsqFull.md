# lstsqFull

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
lstsqFull(A: LinalgMatrixInput, b: readonly number[] | Float64Array, options?: Omit<LstsqOptions, 'fullOutput'>): LstsqResult<number[]>
lstsqFull(A: LinalgMatrixInput, b: readonly (readonly number[])[], options?: Omit<LstsqOptions, 'fullOutput'>): LstsqResult<number[][]>
lstsqFull(A: LinalgMatrixInput, b: readonly number[] | Float64Array | readonly (readonly number[])[], options?: Omit<LstsqOptions, 'fullOutput'>): LstsqResult<number[] | number[][]>
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Structured least-squares solver always returning the full result object.

## Details

- `lstsqFull(A, b, options?)` is `lstsq` with `fullOutput: true` fixed: the return is always `{ x, residuals, rank, singularValues }`, with `residuals` the per-column sums of squared residuals when `m > n` and full rank (empty otherwise).
- The cutoff options match [`lstsq`](lstsq.md).

## Options

- `options.rcond` / `options.cond` — singular-value cutoff.

## Examples

### Basic Examples

```ts
lstsqFull(
  [
    [2, 0],
    [0, 3],
  ],
  [4, 6]
).x; // => [2, 2]
```

## See Also

[`lstsq`](lstsq.md) is the default-solution entry.
