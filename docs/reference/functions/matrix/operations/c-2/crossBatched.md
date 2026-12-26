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

Batched 3-D cross product along the last two axes.

## Details

- `crossBatched(a, b, options?)` computes the cross product page by page for stacks of 3-vectors stored in the last axis, keeping any leading batch axes.
- The last axis must hold `3` for both operands (or `2`, on request — see Options).

## Options

- `options.axis` — which trailing axis holds the components. Check the type of `CrossBatchedOptions` in the source for the exact key set.

## Examples

### Basic Examples

```ts
crossBatched([[1, 0, 0]], [[0, 1, 0]]); // => [[0, 0, 1]]
```

## See Also

[`cross`](../../../functions/factories/a-c/cross.md) in the `functions` package computes one cross product, and [`matmulBatched`](../m/matmulBatched.md) batches the matrix product.
