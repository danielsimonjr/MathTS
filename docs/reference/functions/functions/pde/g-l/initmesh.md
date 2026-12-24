# initmesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-mesh/mesh-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-mesh/mesh-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
initmesh(g: number[][] | PDEGeometry, options?: PDEMeshOptions): PDEInitMeshResult
```

**See Also:** [`findElements`](../e-f/findElements.md) · [`findNodes`](../e-f/findNodes.md) · [`generateMesh`](generateMesh.md)
<!-- END GENERATED -->

Legacy 2-D mesh generator returning the classic `{ p, e, t }` matrices.

## Details

- `initmesh(g, options?)` accepts a decomposed geometry matrix `dl` or a 2-D `PDEGeometry` (a 3-D geometry throws) and returns `PDEInitMeshResult` with rows `p`, `e`, `t`.
- `p` holds point coordinates, `e` the boundary edge segments, and `t` the triangles with their subdomain column — the matrices [`refinemesh`](../p-r/refinemesh.md) and [`solvepde`](../s-w/solvepde.md) accept.

## Examples

### Basic Examples

```ts
const dl = decsg([1, 0, 0, 1], 'C1', ['C1']).dl;
const m = initmesh(dl);
m.p[0].length; // => 61
```

## See Also

[`generateMesh`](generateMesh.md) for the `FEMesh` object, and [`refinemesh`](../p-r/refinemesh.md).
