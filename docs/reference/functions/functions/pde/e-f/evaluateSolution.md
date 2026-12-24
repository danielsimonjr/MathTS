# evaluateSolution

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-results/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-results/interpolation.ts)

**Surfaces:** functions export

**Usage**

```ts
evaluateSolution(target: PDEInterpolant | InterpolatablePDEResult, xq: number | number[], yq: number | number[], zqOrEq?: number | number[], eqOrStep?: number, stepIdx?: number): number | number[] | number[][]
```

**See Also:** [`interpolateSolution`](../g-l/interpolateSolution.md) · [`pdeInterpolant`](../p-r/pdeInterpolant.md)
<!-- END GENERATED -->

Evaluates a solution or interpolant at arbitrary points.

## Details

- `evaluateSolution(target, xq, yq, ...)` accepts a `StationaryResults`/`TimeDependentResults`/`EigenResults`/`PDEInterpolant` and the query coordinates; `xq` and `yq` must both be scalars or both arrays, and 3-D solutions take `zq`.
- On a results object the remaining arguments pick the coupled equation (`eqOrStep`) and the time step (`stepIdx`); the returned value is the interpolated field, one number per query point.
- The interpolation is the finite-element shape-function interpolation over the mesh element containing the point; outside the mesh an extrapolation or `NaN` results as the interpolation returns.

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
generateMesh(m);
specifyCoefficients(m, { m: 0, d: 1, c: 1, a: 0, f: 1 });
applyBoundaryCondition(m, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
const r = solvepde(m);
const v = evaluateSolution(r, [0.25, 0.75], [0.5, 0.5]);
v.map((x) => Number(x.toFixed(4))); // => [0.0573, 0.0573]
```

## See Also

[`interpolateSolution`](../g-l/interpolateSolution.md) and [`evaluateGradient`](evaluateGradient.md).
