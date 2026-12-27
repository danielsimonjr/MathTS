# GrubbsClassic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
GrubbsClassic(v: SplineVectorInput, a = 0.05): [number, number, number]
```

**See Also:** [`Grubbs`](Grubbs.md) · [`ThreeSigma`](../t-w/ThreeSigma.md) · [`excludedata`](../e/excludedata.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmax`](../l-1/localmax.md) · [`localmin`](../l-1/localmin.md) · [`markNaN`](../m/markNaN.md) · [`matchNaN`](../m/matchNaN.md)
<!-- END GENERATED -->

Classic single-point Grubbs outlier test (Mathcad `GrubbsClassic`).

## Details

- `GrubbsClassic(v, a?)` tests only the most extreme point of the data with the Grubbs statistic `|x - mean| / s` at significance `a` (default `0.05`), and returns `[index, statistic, distance from the critical value]` — a positive distance marks the point as an outlier.
- All points enter mean and standard deviation, so a large outlier inflates both and hides the next one; iterate the test by dropping winners.
- At least 3 entries are required.

## Examples

### Basic Examples

```ts
GrubbsClassic([199.31, 199.53, 200.19, 200.82, 201.92, 201.95, 202.18, 245.57]); // => [7, 2.468764611212452, 0.34211952401698653]
```

## See Also

[`Grubbs`](Grubbs.md) tests every point, and [`ThreeSigma`](../t-w/ThreeSigma.md) is the distribution-free shortcut.
