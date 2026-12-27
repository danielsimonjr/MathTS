# monteCarloIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/monte-carlo.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/monte-carlo.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
monteCarloIntegrate(f: (x: f64[]) => f64, boundsInput: NativeMatrixInput<readonly Bound[]>, opts: MonteCarloOptions = {}): MonteCarloResult
```

<!-- END GENERATED -->

Monte-Carlo and quasi-Monte-Carlo integration.

## Details

- `monteCarloIntegrate(f, bounds, opts?)` estimates the integral of the point-valued `f` over the axis-aligned box — one `[lo, hi]` pair per dimension — by random sampling; `opts.n` (default `1e5`) sets the draws and `opts.seed` makes the run reproducible.
- The result `{ estimate, stderr }` carries the estimate and its standard error; a quasi-Monte-Carlo sequence can halve the error rate through the `qmc` option where the module exposes it.
- High-dimensional boxes are where the method wins over adaptive grids.

## Examples

### Basic Examples

Integrate `x^2` over `[0, 1]`, whose value is `1/3`:

```ts
const r = monteCarloIntegrate((x) => x[0] ** 2, [[0, 1]], { n: 1e5, seed: 42 });
r.estimate; // => 0.33461282373958107
r.stderr; // => 0.0009465324087173131
```

## See Also

[`qmcQuad`](../q/qmcQuad.md) runs the low-discrepancy sequence variant, and [`cubature`](../c-2/cubature.md) adapts deterministically.
