# paretosearch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/pareto-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/pareto-search.ts)

**Surfaces:** functions export

**Usage**

```ts
paretosearch(fun: (x: number[]) => number[], nvars: number, opts: ParetosearchOptions = {}): ParetoSearchResult
```

**See Also:** [`gamultiobj`](../g-h/gamultiobj.md)
<!-- END GENERATED -->

Pareto front search by pattern search (MATLAB `paretosearch`).

## Details

- `paretosearch(fun, nvars, opts)` evolves a population of pattern-search steps toward the non-dominated front of the vector objective, returning `{ x, fval, exitflag, message }` with one point per front member sorted along the first objective.
- Every variable needs finite bounds (`lb`/`ub`), and the tolerances, population size and the seed tune the run; the search stops when the front moves less than `paretoSetChangeTolerance`.
- Multiobjective pattern steps keep the derivative-free property of the underlying `patternsearch`.

## Examples

### Basic Examples

The front of the two-parabola problem spreads over `[0, 2]`:

```ts
const r = paretosearch((x) => [x[0] * x[0], (x[0] - 2) ** 2], 1, { lb: [0], ub: [3] });
r.x.length; // => 60
r.success; // => true
```

## See Also

[`gamultiobj`](../g-h/gamultiobj.md) evolves the front instead, [`fminimax`](../f-2/fminimax.md) scalarizes with goals, and [`particleswarm`](particleswarm.md) optimizes one objective.
