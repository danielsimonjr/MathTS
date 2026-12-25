# parallelGlobalMinimize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/optimization.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelGlobalMinimize(
  f: (x: number[]) => f64,
  boundsInput: ReadonlyArray<readonly [number, number]>,
  opts?: ParallelGlobalMinimizeOptions
): Promise<number[]>;
function parallelGlobalMinimize(
  f: (x: number[]) => f64,
  boundsInput: VectorMatrix,
  opts?: ParallelGlobalMinimizeOptions
): Promise<OutputMatrix>;
function parallelGlobalMinimize(
  f: (x: number[]) => f64,
  boundsInput: OptimizerBounds,
  opts?: ParallelGlobalMinimizeOptions
): Promise<number[] | OutputMatrix>;
function parallelGlobalMinimize(
  f: (x: number[]) => f64,
  boundsInput: OptimizerBounds,
  opts?: ParallelGlobalMinimizeOptions
): Promise<number[] | OutputMatrix>;
```

**See Also:** [`globalMinimize`](../g/globalMinimize.md) · [`leastSquares`](../l-2/leastSquares.md) · [`maximize`](../m-1/maximize.md) · [`minimize`](../m-1/minimize.md)
<!-- END GENERATED -->

Global minimization with multi-start Nelder-Mead restarts fanned across workers.

## Details

- `f`, [`bounds`](../../../statistics/descriptive-measures/a-c/bounds.md) — Objective (self-contained closure) and box bounds.
- `opts` — `{ nHops, workerCount, seed }` plus minimize options.
- Returns a `Promise<number[]>` for the best point.

## Examples

### Basic Examples

```ts
// `await parallelGlobalMinimize((x) => (x[0] - 1) ** 2 + (x[1] + 2) ** 2, [[-5, 5], [-5, 5]], { nHops: 16, workerCount: 4, seed: 42 })` resolves near [1, -2].
```

## See Also

[`globalMinimize`](../g/globalMinimize.md) runs serially.
