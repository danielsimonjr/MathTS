# trapezoid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/sample-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/sample-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
trapezoid(y: readonly number[] | Float64Array, xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions, opts?: { axis?: number }): number
trapezoid(y: NDNumericInput, xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions, opts?: { axis?: number }): NDNumericArray
trapezoid(y: NDNumericInput, xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions, opts?: { axis?: number }): NDNumericArray
```

**See Also:** [`cumulativeSimpson`](../c-2/cumulativeSimpson.md) · [`romb`](../r-1/romb.md) · [`simpsonSamples`](../s-1/simpsonSamples.md)
<!-- END GENERATED -->

Trapezoidal rule on samples (SciPy `trapezoid`).

## Details

- `trapezoid(y, x?, dx?, axis?)` integrates the sampled values by the trapezoid rule over the explicit sites or the uniform spacing `dx` (default `1`); an N-D array selects the axis.
- One number comes back for the full rule; `cumulativeSimpson` carries the running estimate.

## Examples

### Basic Examples

The parabola samples on `0, 1, 2, 3`:

```ts
trapezoid([0, 1, 4, 9]); // => 9.5
```

## See Also

[`romb`](../r-1/romb.md) extrapolates and [`simpsonSamples`](../s-1/simpsonSamples.md) raises the order; [`integral`](../i/integral.md) adapts on functions.
