# coreNilpotentDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/structured-decomps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/structured-decomps.ts)

**Surfaces:** functions export

**Usage**

```ts
coreNilpotentDecomposition(A: LinalgMatrixInput, tol?: number): CoreNilpotentResult
```

**See Also:** [`BunchKaufmanDecomposition`](../a-b/BunchKaufmanDecomposition.md) · [`CoreNilpotentDecomposition`](../c-1/CoreNilpotentDecomposition.md) · [`JordanDecomposition`](../i-j/JordanDecomposition.md) · [`balance`](../a-b/balance.md) · [`bunchKaufman`](../a-b/bunchKaufman.md) · [`clarksonWoodruffTransform`](../c-1/clarksonWoodruffTransform.md) · [`clarkson_woodruff_transform`](../c-1/clarkson_woodruff_transform.md) · [`decomposition`](../d/decomposition.md)
<!-- END GENERATED -->

Split a square matrix into its core (nonzero eigenvalue) and nilpotent parts.

## Details

- `coreNilpotentDecomposition(A, tol?)` returns `{ C, N, index }`: `C` carries every nonzero eigenvalue of `A`, `N` is nilpotent, `A = C + N`, and `C·N = N·C`; `index` is the nilpotency index (the smallest `k` with `N^k = 0`).
- The split comes from an ordered Schur form: eigenvalues above the tolerance `zTol` (default `1e-10 · max(1, ‖A‖_F)`) go to `C`, the rest to `N`. A nonsingular matrix returns `C = A, N = 0, index = 0`; a purely nilpotent matrix returns `C = 0, N = A`.
- [`DrazinInverse`](../d/DrazinInverse.md) uses exactly this split.
- The input must be square and finite.

## Options

- `tol` — eigenvalue magnitude threshold; the default scales with the Frobenius norm.

## Examples

### Basic Examples

```ts
coreNilpotentDecomposition([
  [0, 1],
  [0, 0],
]).index; // => 2
```

### Scope

```ts
coreNilpotentDecomposition([
  [2, 0],
  [5, 0],
]).N[1][1]; // => 0
```

## See Also

[`CoreNilpotentDecomposition`](../c-1/CoreNilpotentDecomposition.md) is the capitalized spelling and [`DrazinInverse`](../d/DrazinInverse.md) the matching inverse.
