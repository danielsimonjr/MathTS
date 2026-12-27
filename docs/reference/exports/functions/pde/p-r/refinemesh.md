# refinemesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-mesh/refine-mesh.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-mesh/refine-mesh.ts)

**Surfaces:** functions export

**Usage**

```ts
refinemesh(mesh: FEMesh, options?: PDERefineOptions): FEMesh
refinemesh(g: PDEGeometry | number[][], p: number[][], e: number[][], t: number[][], options?: PDERefineOptions): PDERefineResult
refinemesh(first: FEMesh | PDEGeometry | number[][], second?: PDERefineOptions | number[][], e?: number[][], t?: number[][], last: PDERefineOptions = {}): FEMesh | PDERefineResult
```

<!-- END GENERATED -->

Refines a 2-D mesh by edge midpoint splitting (MATLAB `refinemesh`).

## Details

- `refinemesh(dl, p, e, t, options?)` red-refines the classic matrices, splitting every edge at its midpoint: the `p` row grows from 61 to 217 points on the unit circle in the example.
- `refinemesh(mesh, options?)` refines an `FEMesh` object the same way; `options` carries the MATLAB refinement flags.
- The refined `t` keeps the subdomain column, so per-cell coefficient assignments survive refinement.

## Examples

### Basic Examples

```ts
const dl = decsg([1, 0, 0, 1], 'C1', ['C1']).dl;
const m = initmesh(dl);
const r = refinemesh(dl, m.p, m.e, m.t);
m.p[0].length; // => 61
r.p[0].length; // => 217
```

## See Also

[`initmesh`](../g-l/initmesh.md) starts the mesh, and [`jigglemesh`](../g-l/jigglemesh.md) improves its quality.
