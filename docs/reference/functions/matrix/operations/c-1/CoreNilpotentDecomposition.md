# CoreNilpotentDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/structured-decomps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/structured-decomps.ts)

**Surfaces:** functions export

**Usage**

```ts
CoreNilpotentDecomposition(A: LinalgMatrixInput, tol?: number): CoreNilpotentResult
```

**See Also:** [`BunchKaufmanDecomposition`](../a-b/BunchKaufmanDecomposition.md) · [`JordanDecomposition`](../j-l/JordanDecomposition.md) · [`balance`](../a-b/balance.md) · [`bunchKaufman`](../a-b/bunchKaufman.md) · [`clarksonWoodruffTransform`](clarksonWoodruffTransform.md) · [`clarkson_woodruff_transform`](clarkson_woodruff_transform.md) · [`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md) · [`decomposition`](../d/decomposition.md)
<!-- END GENERATED -->

Split a matrix into its core (nonzero eigenvalue) and nilpotent parts.

## Details

- `CoreNilpotentDecomposition(A, tol?)` is the same implementation as `coreNilpotentDecomposition`: see the page [`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md).

## Options

- None.

## Examples

### Basic Examples

```ts
CoreNilpotentDecomposition([
  [0, 1],
  [0, 0],
]).index; // => 2
```

## See Also

[`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md) is the lower-case spelling, [`DrazinInverse`](../d/DrazinInverse.md) inverts the core part only.
