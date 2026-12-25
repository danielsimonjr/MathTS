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

Global minimization by basin-hopping (random perturbation plus local minimum).

## Details

- `f` — Objective.
- [`bounds`](../../../statistics/descriptive-measures/a-c/bounds.md) — Box bounds per coordinate.
- `opts` — Minimize options plus `{ nHops }`.

## Examples

### Basic Examples

```ts
// globalMinimize((x) => (x[0] - 1) ** 2, [[-5, 5]], { nHops: 8 }) finds the basin near 1.
```

## See Also

[`parallelGlobalMinimize`](../p-1/parallelGlobalMinimize.md) fans the hops out.
