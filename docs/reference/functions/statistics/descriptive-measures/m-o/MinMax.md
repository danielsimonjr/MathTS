# MinMax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
MinMax(x: NumericSequence, padding?: number | readonly [number, number]): [number, number]
```

**See Also:** [`AugmentedSymmetricPolynomial`](../a-c/AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](../a-c/BiweightLocation.md) · [`BiweightMidvariance`](../a-c/BiweightMidvariance.md) · [`Counts`](../a-c/Counts.md) · [`Cumulant`](../a-c/Cumulant.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](../a-c/bayes_mvs.md) · [`bounds`](../a-c/bounds.md)
<!-- END GENERATED -->

Smallest and largest elements of a sample as `[min, max]` (`MinMax[list]` parity).

## Details

- The padding argument widens the pair: a number `d` gives `[min − d, max + d]`, and a `[dLow, dHigh]` pair gives `[min − dLow, max + dHigh]`.
- The input must be non-empty.
- A NaN padding returns `[NaN, NaN]`.

## Examples

### Basic Examples

```ts
MinMax([3, 1, 7]); // => [1, 7]
MinMax([3, 1, 7], 0.5); // => [0.5, 7.5]
```

## See Also

[`bounds`](../a-c/bounds.md) returns a `{ min, max }` object.
