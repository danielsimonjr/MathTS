# expmv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
expmv(A: LinalgMatrixInput | SparseMatrix, b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix, t?: number | readonly number[], options?: ExpmvOptions): number[] | number[][] | Array<number[] | number[][]>
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Apply `exp(t·A)·b` without forming `exp(t·A)`.

## Details

- `expmv(A, b, t?, options?)` delegates to `expmMultiply` with the Al-Mohy–Higham kernel: dense or sparse square `A`, vector or multi-column `b`.
- `t` defaults to `1`; an array of time points returns one result per point.
- `options.traceA` optionally supplies the known trace of `A` for shift stabilization.

## Options

- `t` — scalar time (default `1`) or array of time points.
- `options.traceA` — known trace of `A`.

## Examples

### Basic Examples

```ts
expmv(
  [
    [0, 0],
    [0, 0],
  ],
  [1, 2]
); // => [1, 2]
```

## See Also

[`expmMultiply`](expmMultiply.md) is the underlying engine and `expm` in the bridge category forms the exponential.
