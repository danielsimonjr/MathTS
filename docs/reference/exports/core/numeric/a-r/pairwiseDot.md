# pairwiseDot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
pairwiseDot(a: ArrayLike<number>, b: ArrayLike<number>, start?: number, end?: number): number
```

**See Also:** [`divideByScale`](divideByScale.md) · [`extrema`](extrema.md) · [`neumaierCumsum`](neumaierCumsum.md) · [`neumaierSum`](neumaierSum.md) · [`pairwiseDotChecked`](pairwiseDotChecked.md) · [`pairwiseSum`](pairwiseSum.md) · [`pairwiseSumChecked`](pairwiseSumChecked.md) · [`powerOfTwoBelow`](powerOfTwoBelow.md)
<!-- END GENERATED -->

Dot product with pairwise summation of the products.

## Details

- `pairwiseDot(a, b)` computes `Σ aᵢ·bᵢ` with the pairwise tree of `pairwiseSum` applied to the products, without materializing a product array.
- Pairwise addition limits the depth of the sum. Each product still rounds independently and can overflow before it reaches the sum.
- Supply arrays of equal length. The optional range starts at `start` (inclusive, default `0`) and stops at `end` (exclusive, default `a.length`).

## Examples

### Basic Examples

```ts
pairwiseDot([1, 2, 3], [4, 5, 6]); // => 32
```

### Scope

Restrict both vectors to indices 1 and 2.

```ts
pairwiseDot([1, 2, 3, 4], [10, 20, 30, 40], 1, 3); // => 130
```

## See Also

[`pairwiseDotChecked`](pairwiseDotChecked.md) rejects non-number elements, and [`pairwiseSum`](pairwiseSum.md) is the same tree for a single sequence.
