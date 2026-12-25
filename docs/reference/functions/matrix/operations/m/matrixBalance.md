# matrixBalance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/orthogonal-factors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/orthogonal-factors.ts)

**Surfaces:** functions export

**Usage**

```ts
matrixBalance(A: ComplexOrRealMatrixInput, options: MatrixBalanceOptions & { separate: true; }): MatrixBalanceSeparateResult
matrixBalance(A: ComplexOrRealMatrixInput, options?: MatrixBalanceOptions & { separate?: false; }): MatrixBalanceResult
```

**See Also:** [`cossin`](../c-2/cossin.md) · [`diagsvd`](../d/diagsvd.md) · [`orthogonalProcrustes`](../n-o/orthogonalProcrustes.md) · [`qrMultiply`](../q-r/qrMultiply.md)
<!-- END GENERATED -->

Balance a square matrix by permutation and power-of-two diagonal scaling.

## Details

- `matrixBalance(A, options?)` applies the LAPACK `gebal` scheme (`B = T⁻¹·A·T`) with powers of two, so no rounding enters and `B` keeps the exact eigenvalues of `A`; `balance` in this category is the MATLAB 1-norm variant.
- Returns `{ B, T }`; `separate: true` returns `{ B, scaling, perm }` with the factors and permutation separately, and `permute`/`scale` toggle the two steps.

## Options

- `options.permute` — run the permutation step (default `true`).
- `options.scale` — run the scaling step (default `true`).
- `options.separate` — return `{ B, scaling, perm }` instead of `{ B, T }`.

## Examples

### Basic Examples

```ts
const r = matrixBalance([
  [16, 8],
  [0, 4],
]);
r.B[0][0]; // => 16
```

## See Also

[`balance`](../a-b/balance.md) is the MATLAB 1-norm variant, and [`eigvals`](../e/eigvals.md) uses the same balancing internally.
