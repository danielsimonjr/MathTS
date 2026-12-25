# sumSquaredDeviationsChecked

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
sumSquaredDeviationsChecked(xs: ArrayLike<unknown>): number | undefined
```

**See Also:** [`divideByScale`](../a-p/divideByScale.md) · [`extrema`](../a-p/extrema.md) · [`neumaierCumsum`](../a-p/neumaierCumsum.md) · [`neumaierSum`](../a-p/neumaierSum.md) · [`pairwiseDot`](../a-p/pairwiseDot.md) · [`pairwiseDotChecked`](../a-p/pairwiseDotChecked.md) · [`pairwiseSum`](../a-p/pairwiseSum.md) · [`pairwiseSumChecked`](../a-p/pairwiseSumChecked.md)
<!-- END GENERATED -->

`sumSquaredDeviations` that answers `undefined` on a non-number element.

## Details

- `sumSquaredDeviationsChecked(xs)` computes the corrected, shifted two-pass sum of squared deviations when every element is a number and returns `undefined` when any element is not, without a second type pass.
- The bits equal `sumSquaredDeviations(xs)` for number input.
- Fewer than two numbers still give `0`; a length of 2 or more with one non-number element gives `undefined`.

## Options

- None.

## Examples

### Basic Examples

```ts
sumSquaredDeviationsChecked([1, 2, 3]); // => 2
sumSquaredDeviationsChecked([1, 'y', 3]); // => undefined
```

## See Also

[`sumSquaredDeviations`](sumSquaredDeviations.md) is the unchecked default, and [`pairwiseSumChecked`](../a-p/pairwiseSumChecked.md) applies the same convention to the plain sum.
