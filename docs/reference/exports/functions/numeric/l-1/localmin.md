# localmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
localmin(M1: readonly (readonly number[])[], w?: number): number[][]
localmin(x: SplineVectorInput, y: SplineVectorInput, M2: readonly (readonly number[])[], w?: number): number[][]
localmin(M1: ScreeningData, second?: number | SplineVectorInput, M2?: readonly (readonly number[])[], w?: number): number[][]
```

**See Also:** [`Grubbs`](../g-h/Grubbs.md) · [`GrubbsClassic`](../g-h/GrubbsClassic.md) · [`ThreeSigma`](../t-w/ThreeSigma.md) · [`excludedata`](../e/excludedata.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmax`](localmax.md) · [`markNaN`](../m/markNaN.md) · [`matchNaN`](../m/matchNaN.md)
<!-- END GENERATED -->

Local minima of an `(x, y)` sample list (Mathcad `localmin`).

## Details

- `localmin(M1)` reads `M1` as a two-column matrix with columns `x` and `y` and returns the rows where the sample is a strict local minimum in `y`: lower than both neighbors.
- The `(x, y)` pairs come back in sample order; plateaus yield nothing.

## Examples

### Basic Examples

One valley at `x = 2`:

```ts
localmin([
  [0, 1],
  [1, 2],
  [2, 1],
  [3, 2],
  [4, 1],
]); // => [[2, 1]]
```

## See Also

[`localmax`](localmax.md) is the inverse, and the `signal` package's peak finder carries the same neighbor logic with prominence.
