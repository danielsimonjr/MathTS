# globalMinimize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/optimization.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
globalMinimize<T extends OptimizerBounds>(objective: Objective, input: T, opts?: MinimizeOptions & { nHops?: i32; }): T extends VectorMatrix ? OutputMatrix : number[]
```

**See Also:** [`leastSquares`](../l-2/leastSquares.md) · [`maximize`](../m-1/maximize.md) · [`minimize`](../m-1/minimize.md) · [`parallelGlobalMinimize`](../p-1/parallelGlobalMinimize.md)
<!-- END GENERATED -->

Search for a minimum by running a local solver from random starting points.

## Details

- Each row `[lo, hi]` in `bounds` sets the sampling interval for one coordinate. The local search can leave these intervals.
- `nHops` sets the number of local searches (default `20`). Other options pass to the local solver, with a default of `200` iterations per search.
- The result gives the best coordinates found. Runs can differ, and the search cannot certify global optimality.

## Examples

### Basic Examples

```ts
const point = globalMinimize((x) => (x[0] - 1) ** 2, [[-5, 5]], { nHops: 4 });
Math.abs(point[0] - 1) < 1e-5; // => true
```

## See Also

[`parallelGlobalMinimize`](../p-1/parallelGlobalMinimize.md) fans the hops out.
