# localmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
localmax(M1: readonly (readonly number[])[], w?: number): number[][]
localmax(x: SplineVectorInput, y: SplineVectorInput, M2: readonly (readonly number[])[], w?: number): number[][]
localmax(M1: ScreeningData, second?: number | SplineVectorInput, M2?: readonly (readonly number[])[], w?: number): number[][]
```

**See Also:** [`Grubbs`](../g-h/Grubbs.md) · [`GrubbsClassic`](../g-h/GrubbsClassic.md) · [`ThreeSigma`](../t-w/ThreeSigma.md) · [`excludedata`](../e/excludedata.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmin`](localmin.md) · [`markNaN`](../m/markNaN.md) · [`matchNaN`](../m/matchNaN.md)
<!-- END GENERATED -->

Local maxima of an `(x, y)` sample list (Mathcad `localmax`).

## Details

- `localmax(M1)` reads `M1` as a two-column matrix with columns `x` and `y` and returns the rows where the sample is a strict local maximum in `y`: higher than both neighbors, so plateaus yield nothing.
- The `(x, y)` pairs come back in sample order.

## Examples

### Basic Examples

Two peaks at `x = 1` and `x = 3`:

```ts
localmax([
  [0, 1],
  [1, 2],
  [2, 1],
  [3, 2],
  [4, 1],
]); // => [[1, 2], [3, 2]]
```

## See Also

[`localmin`](localmin.md) is the inverse, and the `signal` package's peak finder works on sampled series with prominence.
