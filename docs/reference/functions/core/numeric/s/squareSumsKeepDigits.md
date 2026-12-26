# squareSumsKeepDigits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
squareSumsKeepDigits(saa: number, sbb: number): boolean
```

**See Also:** [`divideByScale`](../a-r/divideByScale.md) · [`extrema`](../a-r/extrema.md) · [`neumaierCumsum`](../a-r/neumaierCumsum.md) · [`neumaierSum`](../a-r/neumaierSum.md) · [`pairwiseDot`](../a-r/pairwiseDot.md) · [`pairwiseDotChecked`](../a-r/pairwiseDotChecked.md) · [`pairwiseSum`](../a-r/pairwiseSum.md) · [`pairwiseSumChecked`](../a-r/pairwiseSumChecked.md)
<!-- END GENERATED -->

Test whether two sums of squares keep every digit.

## Details

- `squareSumsKeepDigits(saa, sbb)` is `true` when both sums are at least the 2^-800 square-sum floor and their product is a normal finite double.
- The caller then uses `saa * sbb` as it is — the square root of the product neither underflowed nor overflowed.
- `false` is the signal to recompute each variable on its own exact power-of-2 scale: divide each variable by `powerOfTwoScaleOf` of its data, form the sums again, and use the scale for the root.
- The floor 2^-800 bounds the rounding error of a subnormal square, so the test is the whole decision, not a heuristic.

## Options

- None.

## Examples

### Basic Examples

```ts
squareSumsKeepDigits(1e-6, 1e-6); // => true
squareSumsKeepDigits(1e-900, 1e-900); // => false
```

## See Also

[`powerOfTwoScaleOf`](../a-r/powerOfTwoScaleOf.md) supplies the recomputation scale, and [`stdFromSquaredDeviations`](stdFromSquaredDeviations.md) applies the same floor to a single root.
