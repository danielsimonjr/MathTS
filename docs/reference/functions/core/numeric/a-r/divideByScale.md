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
- The division by a power of 2 from `powerOfTwoScaleOf` is exact: it changes only the exponent, so no digit of any element is lost.
- `xs` is not changed; the result is a plain array even for a typed-array input.

## Options

- None.

## Examples

### Basic Examples

```ts
divideByScale([4, 8], 4); // => [1, 2]
```

## See Also

[`powerOfTwoScaleOf`](powerOfTwoScaleOf.md) picks the scale, and [`powerOfTwoBelow`](powerOfTwoBelow.md) is its single-number form.
