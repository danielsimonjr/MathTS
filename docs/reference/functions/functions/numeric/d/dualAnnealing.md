# dualAnnealing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/dual-annealing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/dual-annealing.ts)

**Surfaces:** functions export

**Usage**

```ts
dualAnnealing(f: (x: number[]) => number, bounds: SearchBounds, opts: DualAnnealingOptions = {}): OptimizeResult
```

<!-- END GENERATED -->

Global minimization in a box by dual annealing.

## Details

- `dualAnnealing(f, bounds, opts?)` anneals a Tsallis-style visiting distribution over the finite search box and pairs each annealing stage with a local polish search, returning the best point found in an `OptimizeResult`.
- Annealing schedule, local search and budgets sit in `opts` (`maxiter` default `1000`, the seed and the bounds); the run is deterministic for a fixed `seed`.
- An invalid box or an out-of-range option throws a `RangeError`.

## Examples

### Basic Examples

A simple parabola over `[0, 3]` finds its bottom:

```ts
const r = dualAnnealing((x) => (x[0] - 2) ** 2, [[0, 3]]);
r.x; // => [1.9999999999966476]
r.success; // => true
```

### Properties and Relations

The Rastrigin benchmark lands at the global minimum:

```ts
const rastrigin = (x) => x.reduce((s, v) => s + v * v - 10 * Math.cos(2 * Math.PI * v) + 10, 0);
dualAnnealing(
  rastrigin,
  [
    [-5.12, 5.12],
    [-5.12, 5.12],
  ],
  { seed: 1 }
).fun; // => 0
```

## See Also

[`simulatedAnnealing`](../s-2/simulatedAnnealing.md) is the pure annealing form, [`differentialEvolution`](differentialEvolution.md) evolves populations instead, and [`direct`](direct.md) is deterministic.
