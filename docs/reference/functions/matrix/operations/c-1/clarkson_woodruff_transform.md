# clarkson_woodruff_transform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/structured-decomps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/structured-decomps.ts)

**Surfaces:** functions export

**Usage**

```ts
clarkson_woodruff_transform(A: LinalgMatrixInput, sketchSize: number, options?: ClarksonWoodruffOptions): number[][]
```

**See Also:** [`BunchKaufmanDecomposition`](../a-b/BunchKaufmanDecomposition.md) · [`CoreNilpotentDecomposition`](CoreNilpotentDecomposition.md) · [`JordanDecomposition`](../i-j/JordanDecomposition.md) · [`balance`](../a-b/balance.md) · [`bunchKaufman`](../a-b/bunchKaufman.md) · [`clarksonWoodruffTransform`](clarksonWoodruffTransform.md) · [`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md) · [`decomposition`](../d/decomposition.md)
<!-- END GENERATED -->

Snake-case spelling of `clarksonWoodruffTransform`.

## Details

- `clarkson_woodruff_transform(A, sketchSize, options?)` is identical to [`clarksonWoodruffTransform`](clarksonWoodruffTransform.md); see that page for details.

## Options

- The options of [`clarksonWoodruffTransform`](clarksonWoodruffTransform.md) apply unchanged.

## Examples

### Basic Examples

```ts
clarkson_woodruff_transform(
  [
    [2, 0],
    [0, 3],
  ],
  2,
  { seed: 1 }
)[1].length; // => 2
```

## See Also

[`clarksonWoodruffTransform`](clarksonWoodruffTransform.md) is the camel-case spelling.
