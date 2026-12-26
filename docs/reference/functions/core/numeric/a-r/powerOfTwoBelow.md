# powerOfTwoBelow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
powerOfTwoBelow(max: number): number
```

**See Also:** [`divideByScale`](divideByScale.md) · [`extrema`](extrema.md) · [`neumaierCumsum`](neumaierCumsum.md) · [`neumaierSum`](neumaierSum.md) · [`pairwiseDot`](pairwiseDot.md) · [`pairwiseDotChecked`](pairwiseDotChecked.md) · [`pairwiseSum`](pairwiseSum.md) · [`pairwiseSumChecked`](pairwiseSumChecked.md)
<!-- END GENERATED -->

The power of 2 at or below a finite positive number.

## Details

- `powerOfTwoBelow(max)` returns the power of 2 with `p <= max < 2 * p`.
- The exponent is corrected after `Math.log2`, which can round up to the next integer for values just below a power of 2.
- The result is exact, including in the subnormal range, so dividing by it changes only the exponent of a value — an exact `2^-k` division that loses no digits.

## Options

- None.

## Examples

### Basic Examples

```ts
powerOfTwoBelow(5); // => 4
powerOfTwoBelow(8); // => 8
```

## See Also

[`powerOfTwoScaleOf`](powerOfTwoScaleOf.md) applies this to a whole dataset, and [`scaleForVariance`](../s/scaleForVariance.md) widens the test to variance-based callers.
