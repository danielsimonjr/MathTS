# gammaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gammaDist(shape: f64, rateOrOptions?: f64 | GammaDistOptions): Distribution
gammaDist(options: GammaDistNamedOptions): Distribution
```

<!-- END GENERATED -->

Continuous gamma distribution, parameterized by shape and rate (or SciPy scale).

## Details

- The positional second argument is the rate; pass `{ scale }` for SciPy parity, where `scale = 1/rate`.
- Pass `{ shape, scale }` as the first argument for the named SciPy form; passing both `rate` and `scale` throws.
- Shape, rate and scale must all be finite and strictly positive (`NaN`, `±Infinity` and non-positive values throw).
- `gammaDist(1, rate)` equals `exponentialDist(rate)`; the density at `x = 0` is infinite for a shape below 1.

## Examples

### Basic Examples

```ts
gammaDist(2, 2).mean; // => 1
gammaDist(2, 2).pdf(1); // => 0.5413411329464507
gammaDist(2, 2).cdf(1); // => 0.5939941502901617
```

### Scope

```ts
gammaDist(2, { scale: 2 }).mean; // => 4
gammaDist(2, { scale: 2 }).pdf(1); // => 0.15163266492815836
```

### Properties and Relations

```ts
gammaDist(2, 2).variance; // => 0.5
gammaDist(2, 2).skewness; // => 1.414213562373095
gammaDist(2, 2).kurtosis; // => 3
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`erlangDist`](../e-f/erlangDist.md), [`chiSquaredDist`](../c-d/chiSquaredDist.md), and [`generalizedGammaDist`](../g/generalizedGammaDist.md).
