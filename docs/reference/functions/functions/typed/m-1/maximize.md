# maximize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/optimization.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
maximize(f: (x: number[]) => number, x0: readonly number[], opts?: MinimizeOptions & { fullOutput?: false; }): number[]
maximize(f: Objective, x0: OptimizerPoint, opts: MinimizeOptions & { fullOutput: true; }): OptimizeResult
maximize(f: UnitObjective, x0: VectorMatrix, opts?: MinimizeOptions & { fullOutput?: false; }): OutputMatrix
maximize(f: UnitObjective, x0: readonly UnitInstance[] | readonly NumericOrUnit[] | ReadonlyArray<readonly NumericOrUnit[]>, opts?: MinimizeOptions & { fullOutput?: false; }): NumericOrUnit[]
maximize(f: UnitObjective, x0: UnitOptimizerPoint, opts?: MinimizeOptions & { fullOutput?: false; }): NumericOrUnit[] | OutputMatrix
```

**See Also:** [`globalMinimize`](../g/globalMinimize.md) · [`leastSquares`](../l-2/leastSquares.md) · [`minimize`](minimize.md) · [`parallelGlobalMinimize`](../p-1/parallelGlobalMinimize.md)
<!-- END GENERATED -->

Maximize a function by negating the objective and minimizing.

## Details

- `f`, `x0` — Objective and start (Units supported).

## Examples

### Basic Examples

```ts
maximize((x) => -(x[0] - 1) * (x[0] - 1), [0]); // => [1.0000000000000002]
```

## See Also

[[`minimize`](minimize.md)](minimize.md).
