# simulannealbnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/bounded-annealing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/bounded-annealing.ts)

**Surfaces:** functions export

**Usage**

```ts
simulannealbnd(fun: (x: number[]) => number, x0: readonly number[], opts: SimulannealbndOptions = {}): SearchResult
```

<!-- END GENERATED -->

Bounded simulated annealing (MATLAB `simulannealbnd`).

## Details

- `simulannealbnd(fun, x0, opts)` anneals the objective over the bounds — `lb`/`ub` on `opts`, with the optional linear and nonlinear constraint callbacks — returning the best point in an `OptimizeResult`; the temperature schedule, reannealing interval and seed are the MATLAB options of `opts`.
- A fixed seed reproduces the run; budget stops report `success: false` with the exit flag.

## Examples

### Basic Examples

```ts
simulannealbnd((x) => (x[0] - 2) ** 2, [0], { lb: [-1], ub: [3] }).x; // => [1.9978909247147825]
```

## See Also

[`dualAnnealing`](../d/dualAnnealing.md) pairs the schedule with a local polish, and [`simulatedAnnealing`](../s-2/simulatedAnnealing.md) is the SciPy-named form.
