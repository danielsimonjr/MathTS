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
