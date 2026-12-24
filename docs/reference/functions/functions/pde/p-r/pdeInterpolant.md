# pdeInterpolant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-results/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-results/interpolation.ts)

**Surfaces:** functions export

**Usage**

```ts
pdeInterpolant(meshOrP: FEMesh | number[][], uOrT: number[] | number[][], uArg?: number[] | number[][]): PDEInterpolant
```

**See Also:** [`evaluateSolution`](../e-f/evaluateSolution.md) · [`interpolateSolution`](../g-l/interpolateSolution.md)
<!-- END GENERATED -->

Builds a reusable mesh interpolant over nodal values.

## Details

- `pdeInterpolant(meshOrP, u, ...)` wraps an `FEMesh` (or the point matrix `p`) together with a nodal value array — whose length must equal the mesh's node count — into a `PDEInterpolant`; [`evaluateSolution`](../e-f/evaluateSolution.md) reads it at arbitrary points.
- The 3-argument form takes the matrices `(p, t, u)` for meshes built from raw arrays.
- The results classes expose `NodalSolution` directly, so a stationary solve provides the nodal array without extra work.

## Examples

### Basic Examples

```ts
const m = createpde(1);
m.Geometry = fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
generateMesh(m);
specifyCoefficients(m, { m: 0, d: 1, c: 1, a: 0, f: 1 });
applyBoundaryCondition(m, 'dirichlet', 'Edge', [1, 2, 3, 4], { u: 0 });
const r = solvepde(m);
const nodal = r.NodalSolution.map((x) => (Array.isArray(x) ? x[0] : x));
const itp = pdeInterpolant(r.Mesh, nodal);
Number(evaluateSolution(itp, 0.5, 0.5).toFixed(4)); // => 0.0735
```

## See Also

[`evaluateSolution`](../e-f/evaluateSolution.md) reads the interpolant, and [`interpolateSolution`](../g-l/interpolateSolution.md) shortcuts from the results object.
