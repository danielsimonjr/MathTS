# evaluateGradient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-results/gradients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-results/gradients.ts)

**Surfaces:** functions export

**Usage**

```ts
evaluateGradient(results: GradientPDEResult, xq?: number | number[], yq?: number | number[], zqOrEq?: number | number[], eqOrStep?: number, stepIdx?: number): PDEGradientResult
```

**See Also:** [`evaluateCGradient`](evaluateCGradient.md)
<!-- END GENERATED -->

Evaluates the spatial gradient of a solution at points.

## Details

- `evaluateGradient(results, xq, yq, ...)` returns `{ ux, uy, uz? }` — one array per axis, holding `∂u/∂x` and `∂u/∂y` (and `z`) at each query point; the trailing arguments pick the coupled equation and time step.
- The arrays align with the query points in order, so a list of points gives one gradient entry each.

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
generateMesh(m);
specifyCoefficients(m, { m: 0, d: 1, c: 1, a: 0, f: 1 });
applyBoundaryCondition(m, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
const r = solvepde(m);
const g = evaluateGradient(r, 0.25, 0.5);
Number(g.ux[0].toFixed(4)); // => 0.1333
Number(g.uy[0].toFixed(4)); // => 0
```

## See Also

[`evaluateCGradient`](evaluateCGradient.md) adds the coefficients at the query point, and [`evaluateSolution`](evaluateSolution.md).
