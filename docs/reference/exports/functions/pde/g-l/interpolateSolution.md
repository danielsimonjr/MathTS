# interpolateSolution

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-results/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-results/interpolation.ts)

**Surfaces:** functions export

**Usage**

```ts
interpolateSolution(results: InterpolatablePDEResult, xq: number | number[], yq: number | number[], zqOrEq?: number | number[], eqOrStep?: number, stepIdx?: number): number | number[]
```

**See Also:** [`evaluateSolution`](../e-f/evaluateSolution.md) · [`pdeInterpolant`](../p-r/pdeInterpolant.md)
<!-- END GENERATED -->

Interpolates a results object at arbitrary points.

## Details

- `interpolateSolution(results, xq, yq, ...)` returns the interpolated solution values (a list when the queries are arrays); `xq` and `yq` must both be scalars or both be arrays.
- The remaining arguments pick the coupled equation and time step, matching [`evaluateSolution`](../e-f/evaluateSolution.md)'s addressing on results objects.

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
generateMesh(m);
specifyCoefficients(m, { m: 0, d: 1, c: 1, a: 0, f: 1 });
applyBoundaryCondition(m, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
const r = solvepde(m);
const v = interpolateSolution(r, [0.25, 0.5], [0.5, 0.5]);
v.map((x) => Number(x.toFixed(4))); // => [0.0573, 0.0735]
```

## See Also

[`pdeInterpolant`](../p-r/pdeInterpolant.md) wraps a mesh and nodal values into the reusable interpolant, and [`evaluateGradient`](../e-f/evaluateGradient.md).
