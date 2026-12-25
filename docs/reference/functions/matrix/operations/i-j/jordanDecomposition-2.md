# jordanDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/structured-decomps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/structured-decomps.ts)

**Surfaces:** functions export

**Usage**

```ts
jordanDecomposition(A: LinalgMatrixInput): JordanDecompositionResult
```

**See Also:** [`BunchKaufmanDecomposition`](../a-b/BunchKaufmanDecomposition.md) · [`CoreNilpotentDecomposition`](../c-1/CoreNilpotentDecomposition.md) · [`JordanDecomposition`](JordanDecomposition.md) · [`balance`](../a-b/balance.md) · [`bunchKaufman`](../a-b/bunchKaufman.md) · [`clarksonWoodruffTransform`](../c-1/clarksonWoodruffTransform.md) · [`clarkson_woodruff_transform`](../c-1/clarkson_woodruff_transform.md) · [`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md)
<!-- END GENERATED -->

Lower-case spelling of `JordanDecomposition`.

## Details

- `jordanDecomposition(A)` is identical to [`JordanDecomposition`](JordanDecomposition.md); see that page for details.

## Options

- None.

## Examples

### Basic Examples

```ts
jordanDecomposition([
  [2, 1],
  [0, 2],
]).J[0][1]; // => 1
```

## See Also

[`JordanDecomposition`](JordanDecomposition.md) is the capitalized spelling.
