# cholesky

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/bridge/matrix-factories/cholesky.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/bridge/matrix-factories/cholesky.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cholesky(input: DecompositionMatrixInput, options?: 'lower' | { lower?: true; upper?: false; checkFinite?: boolean; }): CholeskyResult
cholesky(input: DecompositionMatrixInput, options: 'upper' | { upper: true; lower?: false; checkFinite?: boolean; } | { lower: false; upper?: true; checkFinite?: boolean; }): CholeskyUpperArrayResult
cholesky(input: DecompositionMatrixInput, options?: CholeskyModeOption): CholeskyResult | CholeskyUpperArrayResult
```

<!-- END GENERATED -->

Cholesky decomposition of a symmetric positive-definite matrix into `L * Lᵀ` or `Uᵀ * U`.

## Details

- Default (`'lower'`) returns `{ L }` with a positive diagonal; `'upper'` returns `{ U }`.
- `checkFinite` (default `false`) throws a `RangeError` when any entry is not finite.
- Throws when the matrix is not symmetric or not positive definite.

## Examples

### Basic Examples

```ts
cholesky([
  [4, 2],
  [2, 3],
]); // => { L: [[2, 0], [1, 1.4142135623730951]] }
```

### Scope

```ts
cholesky(
  [
    [4, 2],
    [2, 3],
  ],
  'upper'
); // => { U: [[2, 1], [0, 1.4142135623730951]] }
```

## See Also

[`lu`](../../../functions/cas/j-l/lu.md), [`qr`](../../../functions/factories/m-r/qr.md), and [`solve`](../../../functions/cas/s-1/solve-2.md).
