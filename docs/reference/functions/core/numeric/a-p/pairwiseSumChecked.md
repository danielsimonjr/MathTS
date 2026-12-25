# pairwiseSumChecked

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
pairwiseSumChecked(xs: ArrayLike<unknown>): number | undefined
```

**See Also:** [`divideByScale`](divideByScale.md) · [`extrema`](extrema.md) · [`neumaierCumsum`](neumaierCumsum.md) · [`neumaierSum`](neumaierSum.md) · [`pairwiseDot`](pairwiseDot.md) · [`pairwiseDotChecked`](pairwiseDotChecked.md) · [`pairwiseSum`](pairwiseSum.md) · [`powerOfTwoBelow`](powerOfTwoBelow.md)
<!-- END GENERATED -->

`pairwiseSum` that answers `undefined` on a non-number element.

## Details

- `pairwiseSumChecked(xs)` sums with the same pairwise tree and the same bits as `pairwiseSum` for number input, and returns `undefined` when any element it reads is not a number.
- The type check runs in the loop that adds each element, so no second pass is needed.
- An array hole reads as `undefined` and gives `undefined` like any other non-number element.
- An input that is not array-like throws a `TypeError` that names the caller.

## Options

- None.

## Examples

### Basic Examples

```ts
pairwiseSumChecked([1, 2, 3]); // => 6
pairwiseSumChecked([1, 'x', 3]); // => undefined
```

## See Also

[`pairwiseSum`](pairwiseSum.md) is the unchecked default, and [`sumSquaredDeviationsChecked`](../r-t/sumSquaredDeviationsChecked.md) applies the same checked convention to squared deviations.
