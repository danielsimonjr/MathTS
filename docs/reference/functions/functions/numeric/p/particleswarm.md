# particleswarm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/particle-swarm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/particle-swarm.ts)

**Surfaces:** functions export

**Usage**

```ts
particleswarm(fun: (x: number[]) => number, nvars: number, opts: ParticleswarmOptions = {}): SearchResult
```

<!-- END GENERATED -->

Particle-swarm minimization (MATLAB `particleswarm`).

## Details

- `particleswarm(fun, nvars, opts)` flies a swarm over the box with inertia, cognitive and social pulls, returning the best point found in an `OptimizeResult`; every variable needs finite bounds.
- The swarm size, inertia range, self-adjustment and social adjustment, neighbor count, tolerances and seed ride on `opts`; a fixed seed reproduces the run.
- Nonlinear constraints enter through `opts.nonlcon` with the penalty scheme of the module.

## Examples

### Basic Examples

```ts
particleswarm((x) => (x[0] - 2) ** 2, 1, { lb: [0], ub: [3] }).x; // => [2.000000002050455]
```

## See Also

[`patternsearch`](patternsearch.md) is derivative-free without swarms, [`differentialEvolution`](../d/differentialEvolution.md) the SciPy-named competitor, and [`gamultiobj`](../g-h/gamultiobj.md) the vector-objective form.
