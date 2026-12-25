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

Monte Carlo sample from distribution specifiers, or propagate them through a model.

## Details

- `montecarlo(specs, n, opts?)` draws an `n x d` matrix (one `Normal`, `LogNormal`, `Uniform`, `Weibull` or `*Dist` specifier per column); `montecarlo(fn, n, specs, opts?)` evaluates `fn(x_i)` on the draws and returns `{ samples, outputs, combined, mean, std, min, max, quantiles }`.
- `seed` fixes the run.

## Examples

### Basic Examples

```ts
const s = montecarlo([Normal(2, 1), Uniform(0, 1)], 3, { seed: 1 });
s.map((r) => r.slice(0, 2)); // => [[2.3241134838929294, 0.002735721180215478], [2.0688538921781143, 0.9810509674716741], [3.857470787439854, 0.281103502959013]]
montecarlo((x) => x[0] + x[1], 4, [Normal(1, 0.5), Normal(1, 0.5)], { seed: 1 }).mean; // => 2.2300901520257064
```

## See Also

[`randn`](../../random-generators/d-r/randn.md) draws raw normals; [`monteCarloTest`](../../distribution-api/l-t/monteCarloTest.md) tests a statistic against the null.
