# neumaierSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
neumaierSum(xs: ArrayLike<number>): number
```

**See Also:** [`divideByScale`](divideByScale.md) · [`extrema`](extrema.md) · [`neumaierCumsum`](neumaierCumsum.md) · [`pairwiseDot`](pairwiseDot.md) · [`pairwiseDotChecked`](pairwiseDotChecked.md) · [`pairwiseSum`](pairwiseSum.md) · [`pairwiseSumChecked`](pairwiseSumChecked.md) · [`powerOfTwoBelow`](powerOfTwoBelow.md)
<!-- END GENERATED -->

Sum with Neumaier compensation.

## Details

- Each addition updates a running sum and a correction for rounding. The algorithm compares the magnitudes of both operands to calculate the correction, even when the incoming value is larger.
- Use this method when large terms nearly cancel, as in a conservation check. The correction itself uses floating-point addition and can lose small terms.
- An empty input gives `0`. An infinite term can produce `NaN` when the correction subtracts infinities.

## Examples

### Basic Examples

```ts
neumaierSum([1, 2, 3, 4]); // => 10
neumaierSum([1e16, 1, -1e16]); // => 1
```

### Possible Issues

Here the correction loses the unit term while adding it to `1e16`. The mathematical sum is 1.

```ts
neumaierSum([1e40, 1e16, 1, -1e16, -1e40]); // => 0
Number.isNaN(neumaierSum([Infinity])); // => true
```

## See Also

[`neumaierCumsum`](neumaierCumsum.md) carries the same compensation through the running prefixes, and [`pairwiseSum`](pairwiseSum.md) is the faster default sum.
