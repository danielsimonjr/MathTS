# run

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/multi-start.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/multi-start.ts)

**Surfaces:** functions export

**Usage**

```ts
run(solver: GlobalSearch | MultiStart, problem: OptimProblemStructure, starts?: number | StartPointSet | readonly StartPointSet[]): MultiStartResult
```

**See Also:** [`listStartPoints`](../l-1/listStartPoints.md)
<!-- END GENERATED -->

Run a GlobalSearch or MultiStart solver (MATLAB `run`).

## Details

- `run(solver, problem, starts?)` executes the prepared solver on the problem created by `createOptimProblem` and returns the best solution with the distinct solution list; `MultiStart` needs the start count or set, `GlobalSearch` must not receive one.
- The local solver inside the problem must be `fmincon` for `GlobalSearch`.

## Examples

### Basic Examples

Search the banana-shaped valley from many starts:

```ts
const prob = createOptimProblem('fmincon', {
  objective: (x) => (x[0] - 1) ** 2,
  x0: [0],
  lb: [-2],
  ub: [2],
});
run(new GlobalSearch({}), prob).x; // => [1]
```

## See Also

`createOptimProblem` prepares the problem, and [`listStartPoints`](../l-1/listStartPoints.md) expands the start sets.
