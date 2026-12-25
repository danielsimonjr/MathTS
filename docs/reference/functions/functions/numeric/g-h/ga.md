# ga

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/genetic-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/genetic-search.ts)

**Surfaces:** functions export

**Usage**

```ts
ga(fun: (x: number[]) => number, nvars: number, opts: GaOptions = {}): GaResult
```

<!-- END GENERATED -->

Genetic algorithm minimization with constraints (MATLAB `ga`).

## Details

- `ga(fun, nvars, opts?)` evolves a population over the bounds and linear constraints, with Deb's 2000 rule for nonlinear constraints (feasible beats infeasible, smaller violation wins), and returns the best member with the last population.
- `opts.lb`/`opts.ub` bound, `opts.intcon` (zero-based indices) forces integrality as far as rounding allows, and the `A`/`b`/`Aeq`/`beq` fields name the linear constraints; the result carries the fields of the MATLAB `ga` output where the solver reports them.
- A fixed seed reproduces the run; an unknown option throws.

## Examples

### Basic Examples

Integer minimization finds the exact `(0, 2)`:

```ts
ga((x) => x[0] ** 2 + (x[1] - 2) ** 2, 2, { lb: [-5, -5], ub: [5, 5], intcon: [0, 1], seed: 1 }).x; // => [0, 2]
```

Without integrality the result approximates:

```ts
ga((x) => x[0] ** 2 + (x[1] - 2) ** 2, 2, { lb: [-5, -5], ub: [5, 5] }).x;
// => [0.000060925300925722116, 1.9998201161190554]
```

## See Also

[`gamultiobj`](gamultiobj.md) evolves a Pareto front, [`differentialEvolution`](../d/differentialEvolution.md) is the SciPy-style cousin, and [`particleswarm`](../p/particleswarm.md) is the other population search.
