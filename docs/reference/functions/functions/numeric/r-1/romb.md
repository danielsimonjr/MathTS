# romb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/sample-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/sample-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
romb(y: readonly number[] | Float64Array, dxOrOpts?: number | RombOptions, opts?: { axis?: number }): number
romb(y: NDNumericInput, dxOrOpts?: number | RombOptions, opts?: { axis?: number }): NDNumericArray
romb(y: NDNumericInput, dxOrOpts?: number | RombOptions, opts?: { axis?: number }): NDNumericArray
```

**See Also:** [`cumulativeSimpson`](../c-2/cumulativeSimpson.md) · [`simpsonSamples`](../s-1/simpsonSamples.md) · [`trapezoid`](../t-w/trapezoid.md)
<!-- END GENERATED -->

Romberg integration on equispaced samples (SciPy `romb`).

## Details

- `romb(y, dx?, axis?, show?)` integrates the tabulated values `y` along `axis` by Richardson-extrapolated trapezoid sums, needing `2^k + 1` samples with spacing `dx` (default `1`).
- `show: true` prints the extrapolation tableau; the exactness doubles with each doubling of the sample count.

## Examples

### Basic Examples

Integrate the parabola over five equispaced samples:

```ts
romb([0, 1, 4, 9, 16]); // => 21.333333333333332
```

## See Also

[`cumulativeSimpson`](../c-2/cumulativeSimpson.md) carries the running integrals of samples, [`trapezoid`](../t-w/trapezoid.md) the plain rule, and [`quadgk`](../q/quadgk.md) the adaptive function form.
