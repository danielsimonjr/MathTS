# Normal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/sampling-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/sampling-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
Normal(mu?: number, sigma?: number): MonteCarloDistSpec
```

**See Also:** [`LogNormal`](LogNormal.md) · [`Uniform`](../r-w/Uniform.md) · [`Weibull`](../r-w/Weibull.md) · [`lhsdesign`](lhsdesign.md) · [`lhsnorm`](lhsnorm.md) · [`montecarlo`](montecarlo.md)
<!-- END GENERATED -->

Distribution specifier for `montecarlo`, wrapping the normal law.

## Details

- `Normal(mu, sigma)` (defaults 0 and 1) builds a specifier usable with `montecarlo`; `sigma` must be positive.

## Examples

### Basic Examples

```ts
Normal(2, 1).mean; // => 2
```

## See Also

{montecarlo@experimental-design} consumes the specifiers.
