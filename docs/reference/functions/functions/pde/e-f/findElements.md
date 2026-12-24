# findElements

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-mesh/mesh-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-mesh/mesh-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
findElements(mesh: FEMesh, queryType: 'box' | 'radius' | 'region' | 'attached', ...args: unknown[]): number[]
```

**See Also:** [`findNodes`](findNodes.md) · [`generateMesh`](../g-l/generateMesh.md) · [`initmesh`](../g-l/initmesh.md)
<!-- END GENERATED -->

Finds mesh elements by a topological or geometric query.

## Details

- `findElements(mesh, queryType, ...args)` supports `'box'`, `'radius'`, `'region'` and `'attached'`: the box and radius queries select by coordinates, the region query by boundary edge (2-D) or face (3-D) IDs, and the attached query by node IDs.
- Returns the sorted list of matching 1-based element IDs.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const mesh = generateMesh(g, { GeometricOrder: 'linear' });
findElements(mesh, 'box', [0, 0.6], [0, 0.6]).length; // => 12
```

## See Also

[`findNodes`](findNodes.md) is the node counterpart, and [`meshQuality`](../m-n/meshQuality.md) scores elements.
