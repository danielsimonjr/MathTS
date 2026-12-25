# LogNormal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/sampling-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/sampling-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
LogNormal(mu?: number, sigma?: number): MonteCarloDistSpec
```

**See Also:** [`Normal`](Normal.md) · [`Uniform`](../r-w/Uniform.md) · [`Weibull`](../r-w/Weibull.md) · [`lhsdesign`](lhsdesign.md) · [`lhsnorm`](lhsnorm.md) · [`montecarlo`](montecarlo.md)
<!-- END GENERATED -->

Distribution specifier for `montecarlo`, wrapping the lognormal law.

## Details

- `LogNormal(mu, sigma)` (defaults 0 and 1) parameterizes the logarithms, as the lognormal law does.

## Examples

### Basic Examples

```ts
LogNormal(0, 1) instanceof Object; // => true
```

## See Also

{Normal@experimental-design} is the plain form; {montecarlo@experimental-design} consumes the specifiers.
