# crossBatched

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/batched-linalg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/batched-linalg.ts)

**Surfaces:** functions export

**Usage**

```ts
crossBatched(a: PageArrayInput, b: PageArrayInput, options?: CrossBatchedOptions): unknown
```

**See Also:** [`choleskyBatched`](../c-1/choleskyBatched.md) · [`detBatched`](../d/detBatched.md) · [`eigBatched`](../e/eigBatched.md) · [`invBatched`](../i-j/invBatched.md) · [`matmulBatched`](../m/matmulBatched.md) · [`solveBatched`](../s-1/solveBatched.md) · [`svdBatched`](../s-2/svdBatched.md)
<!-- END GENERATED -->

Compute cross products of batches of two- or three-component vectors.

## Details

- `crossBatched(a, b, options?)` broadcasts the batch dimensions and pairs vectors along the selected component axes.
- Two planar inputs give one signed scalar per pair, `a₀ b₁ - a₁ b₀`. If either vector has three components, a missing third component is treated as zero and the output has three components.

## Options

- `axis` chooses the component axis for all operands and defaults to the last axis (`-1`).
- `axisa` and `axisb` override that choice for each input. `axisc` places the component axis of a vector output and has no effect on scalar results.

## Examples

### Basic Examples

```ts
crossBatched([[1, 0, 0]], [[0, 1, 0]]); // => [[0, 0, 1]]
```

### Options

Store the two planar vectors in columns and broadcast a single vector across them. The signs indicate opposite orientations.

```ts
crossBatched(
  [
    [1, 0],
    [0, 1],
  ],
  [1, 1],
  { axisa: 0 }
); // => [1, -1]
```

## See Also

[`cross`](../../../functions/factories/a-c/cross.md) in the `functions` package computes one cross product, and [`matmulBatched`](../m/matmulBatched.md) batches the matrix product.
