# Grubbs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
Grubbs(v: SplineVectorInput, a = 0.05): [number, number, number][]
```

**See Also:** [`GrubbsClassic`](GrubbsClassic.md) · [`ThreeSigma`](../t-w/ThreeSigma.md) · [`excludedata`](../e/excludedata.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmax`](../l-1/localmax.md) · [`localmin`](../l-1/localmin.md) · [`markNaN`](../m/markNaN.md) · [`matchNaN`](../m/matchNaN.md)
<!-- END GENERATED -->

Grubbs outlier test applied to every point (Mathcad `Grubbs`).

## Details

- `Grubbs(v, a?)` tests each point with the statistic `|x - mean| / s` against the Student-t critical value at level `a / (2N)` (default `a = 0.05`), where mean and standard deviation include all points.
- The result rows `[index, statistic, distance above the critical value]` list one entry per detected outlier, most extreme first, index zero-based; an empty array means no outliers.
- `GrubbsClassic` runs the same test on the single most extreme point only, and the data needs at least 3 entries either way.

## Examples

### Basic Examples

The 245.57 spike in a run near 200:

```ts
Grubbs([199.31, 199.53, 200.19, 200.82, 201.92, 201.95, 202.18, 245.57]); // => [[7, 2.468764611212452, 0.34211952401698653]]
```

## See Also

[`GrubbsClassic`](GrubbsClassic.md) tests one point, [`ThreeSigma`](../t-w/ThreeSigma.md) applies the cruder sigma rule, and the `statistics` package computes the t quantiles it uses.
