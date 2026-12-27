# decomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/structured-decomps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/structured-decomps.ts)

**Surfaces:** functions export

**Usage**

```ts
decomposition(A: LinalgMatrixInput, type?: DecompositionType, options?: DecompositionOptions): MatrixDecomposition
```

**See Also:** [`BunchKaufmanDecomposition`](../a-b/BunchKaufmanDecomposition.md) · [`CoreNilpotentDecomposition`](../c-1/CoreNilpotentDecomposition.md) · [`JordanDecomposition`](../i-j/JordanDecomposition.md) · [`balance`](../a-b/balance.md) · [`bunchKaufman`](../a-b/bunchKaufman.md) · [`clarksonWoodruffTransform`](../c-1/clarksonWoodruffTransform.md) · [`clarkson_woodruff_transform`](../c-1/clarkson_woodruff_transform.md) · [`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md)
<!-- END GENERATED -->

Build a reusable decomposition object for a matrix.

## Details

- `decomposition(A, type?, options?)` wraps `A` in a `MatrixDecomposition` whose `solve(b)`, `solveRight(b)`, and `factors` accessors reuse the chosen factorization: `'auto'` (default) picks by structure (diagonal, triangular, Hermitian Cholesky, symmetric LDL, LU, or QR), and a named type forces one.
- `type` is one of `'auto'`, `'diagonal'`, `'triangular'`, `'chol'`, `'ldl'`, `'lu'`, `'qr'`; `options.triangular` hints `'upper'` or `'lower'` for the triangular type.
- Solve calls are read-only on the object, so one factorization serves many right-hand sides.

## Options

- `type` — the forced decomposition (default `'auto'`).
- `options.triangular` — upper/lower hint for `type: 'triangular'`.

## Examples

### Basic Examples

```ts
const d = decomposition([
  [2, 0],
  [0, 4],
]);
d.solve([2, 8]); // => [1, 2]
```

### Scope

```ts
const qrD = decomposition(
  [
    [1, 1],
    [0, 1],
  ],
  'qr'
);
typeof qrD.factors.R; // => 'object'
```

## See Also

[`lu`](../../../functions/cas/j-l/lu.md), [`qr`](../../../functions/factories/m-r/qr.md), and [`chol`](../c-1/chol.md) in the matrix/bridge category expose the single decompositions directly.
