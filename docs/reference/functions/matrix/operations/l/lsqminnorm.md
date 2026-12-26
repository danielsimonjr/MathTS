# lsqminnorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
lsqminnorm(A: LinalgMatrixInput, b: readonly number[] | Float64Array, tolOrOpts: LsqMinNormOptions & { returnInfo: true; }): LsqMinNormInfo<number[]>
lsqminnorm(A: LinalgMatrixInput, b: readonly (readonly number[])[], tolOrOpts: LsqMinNormOptions & { returnInfo: true; }): LsqMinNormInfo<number[][]>
lsqminnorm(A: LinalgMatrixInput, b: readonly number[] | Float64Array, tolOrOpts?: number | (LsqMinNormOptions & { returnInfo?: false; })): number[]
lsqminnorm(A: LinalgMatrixInput, b: readonly (readonly number[])[], tolOrOpts?: number | (LsqMinNormOptions & { returnInfo?: false; })): number[][]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Minimum-norm least-squares solution with tolerance control.

## Details

- `lsqminnorm(A, b, tolOrOpts?)` solves the least-squares problem and returns the minimum-norm solution, cutting small singular values at `tol` (a number) or through `LsqMinNormOptions` — MATLAB `lsqminnorm` semantics.
- `returnInfo: true` returns the structured info object instead of the plain solution.

## Options

- `tolOrOpts` — numeric tolerance or the options object; `returnInfo: true` returns `{ x, rank, singularValues, ... }`-style info.

## Examples

### Basic Examples

```ts
const x = lsqminnorm(
  [
    [1, 0],
    [0, 0],
  ],
  [1, 0]
);
x.length; // => 2
```

## See Also

[`lstsq`](lstsq.md) reports the rank, and [`pinv`](../../../functions/typed/p-1/pinv.md) gives the pseudoinverse route.
