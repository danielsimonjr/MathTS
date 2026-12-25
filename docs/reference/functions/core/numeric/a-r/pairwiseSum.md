# pairwiseSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
pairwiseSum(xs: ArrayLike<number>, start?: number, end?: number, shift?: number): number
```

**See Also:** [`divideByScale`](divideByScale.md) · [`extrema`](extrema.md) · [`neumaierCumsum`](neumaierCumsum.md) · [`neumaierSum`](neumaierSum.md) · [`pairwiseDot`](pairwiseDot.md) · [`pairwiseDotChecked`](pairwiseDotChecked.md) · [`pairwiseSumChecked`](pairwiseSumChecked.md) · [`powerOfTwoBelow`](powerOfTwoBelow.md)
<!-- END GENERATED -->

Sum with pairwise (cascade) summation.

## Details

- `pairwiseSum(xs)` adds the elements of `xs` by recursively halving the range, so numbers of comparable magnitude meet: the error grows as O(log n)·ε instead of the naive `O(n)·ε`.
- The block size is 128, as in NumPy; below it the recursion sums straight through, so small inputs cost the same additions as the naive loop with no recursion overhead.
- Optional arguments select a window: `start` (default 0), `end` (default `xs.length`), and `shift`, which subtracts a common value from each element inside the same loop.
- An input that is not array-like throws a `TypeError` that names the caller; a string is not number data.
- Not exact: `neumaierSum` is, at 2–4× the cost. Pairwise is the default because it is free.

## Options

- None.

## Examples

### Basic Examples

```ts
pairwiseSum([1, 2, 3, 4]); // => 10
```

### A Window with a Shift

```ts
pairwiseSum([0, 5, 10, 20], 1, 3); // => 15
```

## See Also

[`pairwiseSumChecked`](pairwiseSumChecked.md) rejects non-number elements, [`neumaierSum`](neumaierSum.md) is the exact compensated form, and [`neumaierCumsum`](neumaierCumsum.md) carries a running compensation through the prefixes.
