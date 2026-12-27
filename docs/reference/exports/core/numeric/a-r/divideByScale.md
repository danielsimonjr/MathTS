# divideByScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
divideByScale(xs: ArrayLike<number>, scale: number): number[]
```

**See Also:** [`extrema`](extrema.md) · [`neumaierCumsum`](neumaierCumsum.md) · [`neumaierSum`](neumaierSum.md) · [`pairwiseDot`](pairwiseDot.md) · [`pairwiseDotChecked`](pairwiseDotChecked.md) · [`pairwiseSum`](pairwiseSum.md) · [`pairwiseSumChecked`](pairwiseSumChecked.md) · [`powerOfTwoBelow`](powerOfTwoBelow.md)
<!-- END GENERATED -->

Divide a sequence by an exact power-of-2 scale.

## Details

- `divideByScale(xs, scale)` returns a new plain array holding each element of `xs` divided by `scale`.
- Dividing by a power of two preserves the significand when the quotient stays in the normal range. Small components can underflow when the data span many orders of magnitude.
- The input remains unchanged. Typed arrays also yield a plain array.

## Examples

### Basic Examples

```ts
divideByScale([4, 8], 4); // => [1, 2]
```

### Possible Issues

```ts
divideByScale([Number.MIN_VALUE, 2], 2); // => [0, 1]
```

## See Also

[`powerOfTwoScaleOf`](powerOfTwoScaleOf.md) picks the scale, and [`powerOfTwoBelow`](powerOfTwoBelow.md) is its single-number form.
