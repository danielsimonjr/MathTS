# evaluateCGradient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-results/gradients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-results/gradients.ts)

**Surfaces:** functions export

**Usage**

```ts
evaluateCGradient(results: GradientPDEResult, xq?: number | number[], yq?: number | number[], zqOrEq?: number | number[], eqOrStep?: number, stepIdx?: number): PDEGradientResult
```

**See Also:** [`evaluateGradient`](evaluateGradient.md)
<!-- END GENERATED -->

Evaluates the solution gradient together with the coefficients at points.

## Details

- `evaluateCGradient(results, xq, yq, ...)` returns the same `{ ux, uy, uz? }` gradient arrays as [`evaluateGradient`](evaluateGradient.md), plus the coefficient field values the assembly used at the query points (the `C` entries of the results).
- The trailing arguments pick the coupled equation and time step, and the arrays align with the query points.

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
generateMesh(m);
specifyCoefficients(m, { m: 0, d: 1, c: 1, a: 0, f: 1 });
applyBoundaryCondition(m, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
const r = solvepde(m);
const g = evaluateCGradient(r, 0.25, 0.5);
Number(g.ux[0].toFixed(4)); // => 0.1333
```

## See Also

[`evaluateGradient`](evaluateGradient.md) returns the gradient without the coefficient view.
