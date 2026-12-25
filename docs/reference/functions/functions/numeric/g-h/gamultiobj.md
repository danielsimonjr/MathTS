# gamultiobj

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/pareto-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/pareto-search.ts)

**Surfaces:** functions export

**Usage**

```ts
gamultiobj(fun: (x: number[]) => number[], nvars: number, opts: GamultiobjOptions = {}): ParetoSearchResult
```

**See Also:** [`paretosearch`](../p/paretosearch.md)
<!-- END GENERATED -->

Multiobjective genetic algorithm returning a Pareto front (MATLAB `gamultiobj`).

## Details

- `gamultiobj(fun, nvars, opts?)` evolves a population against the vector objective `fun(x) => [f1, f2, ...]` and returns the non-dominated front under the bounds and constraints of `opts` (`lb`, `ub`, seed, population size).
- The result's `x` holds one point per front member, sorted along the first objective, and the objective values ride on the paired `f` field of the result.
- NSGA-style crowding keeps the front spread; a fixed seed reproduces the run.

## Examples

### Basic Examples

The front of the two-parabola problem spreads the segment `[0, 2]`:

```ts
const r = gamultiobj((x) => [x[0] * x[0], (x[0] - 2) ** 2], 1, { lb: [0], ub: [3], seed: 1 });
r.x[0]; // => [0.00002557921537690855]
r.x.at(-1); // => [1.9998327735322727]
r.x.length > 10; // => true
```

## See Also

[`ga`](ga.md) is the single-objective version, and [`paretosearch`](../p/paretosearch.md) searches the front by pattern steps instead.
