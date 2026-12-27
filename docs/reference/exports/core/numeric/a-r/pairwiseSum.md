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

Add a range of numbers using pairwise summation.

## Details

- `pairwiseSum(xs, start, end, shift)` sums `xs[i] - shift` from `start` inclusive to `end` exclusive. The defaults are `0`, `xs.length` and `0`, respectively.
- The algorithm splits ranges longer than 128 elements. In each block it accumulates groups of eight values in separate lanes, combines the lanes in pairs and adds any remaining terms.
- For finite unshifted inputs without overflow, the absolute error bound scales with the sum of the absolute values and the depth of the addition tree. The depth grows logarithmically. Cancellation can still cause a large relative error.
- A non-array-like input such as a string throws a `TypeError`. Use `pairwiseSumChecked` when elements may be missing or nonnumeric.

## Examples

### Basic Examples

```ts
pairwiseSum([1, 2, 3, 4]); // => 10
```

### Scope

Sum the middle two entries, then subtract a baseline of 5 from each before adding.

```ts
pairwiseSum([0, 5, 10, 20], 1, 3); // => 15
pairwiseSum([0, 5, 10, 20], 1, 3, 5); // => 5
```

### Possible Issues

```ts
pairwiseSum([1e16, 1, -1e16]); // => 0
neumaierSum([1e16, 1, -1e16]); // => 1
```

## See Also

[`pairwiseSumChecked`](pairwiseSumChecked.md) rejects non-number elements, [`neumaierSum`](neumaierSum.md) tracks a correction term, and [`neumaierCumsum`](neumaierCumsum.md) carries a running compensation through the prefixes.
