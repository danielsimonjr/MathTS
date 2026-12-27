# cossin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/orthogonal-factors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/orthogonal-factors.ts)

**Surfaces:** functions export

**Usage**

```ts
cossin(X: LinalgMatrixInput | readonly [number[][], number[][], number[][], number[][]], options: CossinOptions & { separate: true; }): CossinSeparateResult
cossin(X: LinalgMatrixInput | readonly [number[][], number[][], number[][], number[][]], options?: CossinOptions & { separate?: false; }): CossinResult
```

**See Also:** [`diagsvd`](../d/diagsvd.md) · [`matrixBalance`](../m/matrixBalance.md) · [`orthogonalProcrustes`](../n-o/orthogonalProcrustes.md) · [`qrMultiply`](../q-r/qrMultiply.md)
<!-- END GENERATED -->

Compute the cosine-sine (CS) decomposition of a partitioned orthogonal matrix.

## Details

- `cossin(X, options?)` factors a square orthogonal matrix into `U · [[I, 0; 0, C], ...] · Vhᵀ`: with the block partition at `(p, q)`, the CS decomposition returns `{ U, CS, Vh }` where `U` and `Vh` are block diagonal orthogonal and `CS` is the cosine-sine matrix built from the angles `theta`.
- Give `X` as one orthogonal square matrix plus `{ p, q }`, or as the four pre-partitioned blocks `[X11, X12, X21, X22]`.
- `options.separate` returns the unfactored form `{ U1, U2, theta, V1h, V2h }`; `options.swapSign` flips the sign convention of the off-diagonal blocks.
- The input must be orthogonal within `1e-10`, or the call throws.

## Options

- `options.p`, `options.q` — block sizes of the partition (`0 < p < m`, `0 < q < m`); required unless the four blocks are given.
- `options.separate` — return the unfactored `{ U1, U2, theta, V1h, V2h }` form.
- `options.swapSign` — flip the off-diagonal sign convention.

## Examples

### Basic Examples

```ts
const r = cossin(
  [
    [1, 0],
    [0, 1],
  ],
  { p: 1, q: 1 }
);
typeof r.CS; // => 'object'
```

## See Also

[`svd`](../s-2/svd.md) gives the other two-sided orthogonal factorization, and [`qr`](../../../functions/factories/m-r/qr.md) the one-sided one.
