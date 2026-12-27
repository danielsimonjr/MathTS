# simpsonSamples

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/sample-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/sample-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
simpsonSamples(y: readonly number[] | Float64Array, xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions, opts?: { axis?: number }): number
simpsonSamples(y: NDNumericInput, xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions, opts?: { axis?: number }): NDNumericArray
simpsonSamples(y: NDNumericInput, xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions, opts?: { axis?: number }): NDNumericArray
```

**See Also:** [`cumulativeSimpson`](../c-2/cumulativeSimpson.md) · [`romb`](../r-1/romb.md) · [`trapezoid`](../t-w/trapezoid.md)
<!-- END GENERATED -->

Composite Simpson integral over samples.

## Details

- `simpsonSamples(y, x?)` applies the composite Simpson 1/3 rule over the full sample list — equidistant with spacing `opts.dx` or at the sites `x`, which must be strictly increasing; the odd/even sample count switches the rule's parity handling per the SciPy convention.
- One number comes back, unlike `cumulativeSimpson`'s running list.

## Examples

### Basic Examples

Integrate the parabola samples over `[0, 3]`:

```ts
simpsonSamples([0, 1, 4, 9], [0, 1, 2, 3]); // => 8.999999999999998
```

## See Also

[`cumulativeSimpson`](../c-2/cumulativeSimpson.md) returns the running value, [`romb`](../r-1/romb.md) extrapolates, and [`trapezoid`](../t-w/trapezoid.md) is the lower-order rule.
