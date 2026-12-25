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
