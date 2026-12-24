# findNodes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-mesh/mesh-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-mesh/mesh-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
findNodes(mesh: FEMesh, queryType: 'box' | 'radius' | 'nearest' | 'region', ...args: unknown[]): number[]
```

**See Also:** [`findElements`](findElements.md) · [`generateMesh`](../g-l/generateMesh.md) · [`initmesh`](../g-l/initmesh.md)
<!-- END GENERATED -->

Finds mesh nodes by a topological or geometric query.

## Details

- `findNodes(mesh, queryType, ...args)` supports the query types `'box'`, `'radius'`, `'nearest'` and `'region'`; the box query takes `[xmin, xmax]` / `[ymin, ymax]` range pairs (and a `zRange` in 3-D), the radius query a center and a radius, the nearest query one point, and the region query boundary edge (2-D) or face (3-D) IDs.
- Returns the sorted list of matching 1-based node IDs.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const mesh = generateMesh(g, { GeometricOrder: 'linear' });
findNodes(mesh, 'box', [0, 0.5], [0, 0.5]).length; // => 9
findNodes(mesh, 'nearest', [0, 0]); // => [1]
```

## See Also

[`findElements`](findElements.md) is the element counterpart, and [`meshToPet`](../m-n/meshToPet.md) exposes the raw matrices.
