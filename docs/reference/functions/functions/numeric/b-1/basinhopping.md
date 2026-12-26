# basinhopping

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/basin-hopping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/basin-hopping.ts)

**Surfaces:** functions export

**Usage**

```ts
basinhopping(f: (x: number[]) => number, x0: readonly number[], opts: BasinhoppingOptions = {}): OptimizeResult
```

<!-- END GENERATED -->

Global minimization by basin hopping (random displacement, local hops, Metropolis test).

## Details

- `basinhopping(f, x0)` runs repeated rounds of a random displacement of the current point, a local minimization from the displaced point, and a Metropolis acceptance test on the local minimum, and returns the lowest local minimum found as an `OptimizeResult` `{ x, fun, success, nit, message }`.
- `options.niter` (default `100`) bounds the hops, `options.T` (default `1`) is the Metropolis temperature (`0` keeps only improvements), and `options.stepsize` (default `0.5`) is the largest per-coordinate displacement, adapted every `options.interval` (default `50`) hops toward the acceptance rate `options.targetAcceptRate` (default `0.5`) by `options.stepwiseFactor` (default `0.9`).
- `options.niterSuccess` stops the run after that many hops without a better minimum.
- `options.takeStep`, `options.acceptTest` and `options.callback` hook custom steps, hop tests (return `false` to reject or `'force accept'`) and an early-stop reporter, and `options.minimizerOptions` forwards settings to the local minimizer; `options.seed` makes the run deterministic.

## Examples

### Basic Examples

The shuffled-Sinewave test function has its global minimum near `-0.195`:

```ts
const r = basinhopping((x) => Math.cos(14.5 * x[0] - 0.3) + (x[0] + 0.2) * x[0], [1], {
  niter: 200,
});
r.x; // => [-0.19506755235628703]
r.fun; // => -1.0008761844426555
```

### Properties and Relations

A zero temperature keeps only downhill moves:

```ts
basinhopping((x) => x[0] * x[0], [5], { T: 0, niter: 10 }).fun; // => 0
```

## See Also

[`dualAnnealing`](../d/dualAnnealing.md), [`simulatedAnnealing`](../s-2/simulatedAnnealing.md) and [`differentialEvolution`](../d/differentialEvolution.md) are the other global searches, and [`brute`](brute.md) samples a fixed grid instead.
