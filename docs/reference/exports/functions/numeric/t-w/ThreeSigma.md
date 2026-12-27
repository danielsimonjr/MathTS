# ThreeSigma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
ThreeSigma(v: SplineVectorInput): [number, number][]
```

**See Also:** [`Grubbs`](../g-h/Grubbs.md) · [`GrubbsClassic`](../g-h/GrubbsClassic.md) · [`excludedata`](../e/excludedata.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmax`](../l-1/localmax.md) · [`localmin`](../l-1/localmin.md) · [`markNaN`](../m/markNaN.md) · [`matchNaN`](../m/matchNaN.md)
<!-- END GENERATED -->

Three-sigma outlier screening (Mathcad `ThreeSigma`).

## Details

- `ThreeSigma(v, a?)` flags the points beyond the mean ± 3 standard deviations computed with all points included, returning `[index, distance in sigmas]` rows at the level `a` (default `0.05`) the module defines; empty without outliers.
- [`Grubbs`](../g-h/Grubbs.md) applies the sharper t-based test to the same data.

## Examples

### Basic Examples

The 100 in a run near 2:

```ts
ThreeSigma([1, 2, 3, 4, 100]); // => [[4, 1.7882666197424677]]
```

## See Also

[`Grubbs`](../g-h/Grubbs.md) and [`GrubbsClassic`](../g-h/GrubbsClassic.md) are the sharper tests, and [`excludedata`](../e/excludedata.md) masks points by rule.
