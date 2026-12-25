# clarksonWoodruffTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/structured-decomps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/structured-decomps.ts)

**Surfaces:** functions export

**Usage**

```ts
clarksonWoodruffTransform(A: LinalgMatrixInput, sketchSize: number, options?: ClarksonWoodruffOptions): number[][]
```

**See Also:** [`BunchKaufmanDecomposition`](../a-b/BunchKaufmanDecomposition.md) · [`CoreNilpotentDecomposition`](CoreNilpotentDecomposition.md) · [`JordanDecomposition`](../i-j/JordanDecomposition.md) · [`balance`](../a-b/balance.md) · [`bunchKaufman`](../a-b/bunchKaufman.md) · [`clarkson_woodruff_transform`](clarkson_woodruff_transform.md) · [`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md) · [`decomposition`](../d/decomposition.md)
<!-- END GENERATED -->

Apply the Clarkson–Woodruff sketch (`S·A`) to reduce a tall matrix to `sketchSize` rows.

## Details

- `clarksonWoodruffTransform(A, sketchSize, options?)` hashes each row of `A` to one of `sketchSize` output rows with a random Rademacher sign and accumulates the signed row; the sketch preserves the least-squares solution up to a known probability bound.
- The default seed makes the run deterministic; `{ seed }` changes the stream.
- `sketchSize` must be a positive integer; the input must be rectangular.

## Options

- `options.seed` — seed for the internal pseudo-random stream (default a fixed constant).

## Examples

### Basic Examples

```ts
typeof clarksonWoodruffTransform(
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  2
); // => 'object'
```

### Scope

```ts
clarksonWoodruffTransform(
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  2,
  { seed: 1 }
)[0].length; // => 2
```

## See Also

[`clarkson_woodruff_transform`](clarkson_woodruff_transform.md) is the snake-case spelling, and [`svdsketch`](../s-2/svdsketch.md) runs the related sketch idea for SVD.
