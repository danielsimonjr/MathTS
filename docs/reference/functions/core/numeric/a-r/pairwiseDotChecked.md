# pairwiseDotChecked

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
pairwiseDotChecked(a: ArrayLike<unknown>, b: ArrayLike<unknown>): number | undefined
```

**See Also:** [`divideByScale`](divideByScale.md) · [`extrema`](extrema.md) · [`neumaierCumsum`](neumaierCumsum.md) · [`neumaierSum`](neumaierSum.md) · [`pairwiseDot`](pairwiseDot.md) · [`pairwiseSum`](pairwiseSum.md) · [`pairwiseSumChecked`](pairwiseSumChecked.md) · [`powerOfTwoBelow`](powerOfTwoBelow.md)
<!-- END GENERATED -->

`pairwiseDot` that answers `undefined` on a non-number element.

## Details

- `pairwiseDotChecked(a, b)` multiplies and sums with the same pairwise tree and bits as `pairwiseDot` for number input, and returns `undefined` when any element of either array that it reads is not a number.
- The type check runs inside the multiply-add loop, so no second pass is needed.
- The two arrays are assumed to have the same length; calls guard the length.

## Options

- None.

## Examples

### Basic Examples

```ts
pairwiseDotChecked([1, 2], [3, 4]); // => 11
pairwiseDotChecked([1, 2], ['x', 4]); // => undefined
```

## See Also

[`pairwiseDot`](pairwiseDot.md) is the unchecked default, and [`pairwiseSumChecked`](pairwiseSumChecked.md) applies the same convention to a single sequence.
