# montecarlo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/sampling-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/sampling-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
montecarlo(specs: readonly (Distribution | MonteCarloDistSpec)[], n: number, opts?: MonteCarloSimOptions): number[][]
montecarlo(fn: (row: number[]) => number, n: number, specs: readonly (Distribution | MonteCarloDistSpec)[], opts?: MonteCarloSimOptions): MonteCarloSimResult
```

**See Also:** [`LogNormal`](LogNormal.md) · [`Normal`](Normal.md) · [`Uniform`](../r-w/Uniform.md) · [`Weibull`](../r-w/Weibull.md) · [`lhsdesign`](lhsdesign.md) · [`lhsnorm`](lhsnorm.md)
<!-- END GENERATED -->
